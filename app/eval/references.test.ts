/**
 * Offline evaluation of the assessors on the real reference signs.
 * Run with: npm run eval
 *  - self: each reference against itself (must pass)
 *  - natural variation: slower/faster, shifted, jittered copies (should pass)
 *  - wrong sign: every other reference (should fail)
 *  - injected errors: hand moved down / movement shrunk (should fail with the right check)
 */
import { readFileSync, readdirSync } from 'node:fs';
import { it } from 'vitest';
import { assess } from '../src/assess';
import type { Frame, Point3, SignRecording } from '../src/lib/types';

const dir = 'public/references';
const recs: SignRecording[] = readdirSync(dir)
  .filter((f: string) => f.endsWith('.json') && f !== 'index.json')
  .map((f: string) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')));

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
const mapPts = (pts: Point3[] | null, fn: (p: Point3) => Point3) => pts?.map(fn) ?? null;
const mapFrames = (r: SignRecording, fn: (f: Frame, i: number) => Frame): SignRecording => ({ ...r, kind: 'attempt', frames: r.frames.map(fn) });

/** time-stretch by factor k (k>1 = slower) */
function stretch(r: SignRecording, k: number): SignRecording {
  const n = Math.round(r.frames.length * k);
  return { ...r, kind: 'attempt', frames: Array.from({ length: n }, (_, i) => ({ ...r.frames[Math.min(r.frames.length - 1, Math.floor(i / k))], t: (i * 1000) / r.fps })) };
}
/** whole signer shifted/scaled in the image (different camera position) + landmark jitter */
function camera(r: SignRecording, dx: number, s: number, jitter: number): SignRecording {
  const f = (p: Point3): Point3 => [0.5 + (p[0] - 0.5) * s + dx + rnd() * jitter, 0.5 + (p[1] - 0.5) * s + rnd() * jitter, p[2]];
  return mapFrames(r, (fr) => ({ t: fr.t, pose: mapPts(fr.pose, f), lh: mapPts(fr.lh, f), rh: mapPts(fr.rh, f) }));
}
/** dominant hand moved down by `dy` (image units) */
function handDown(r: SignRecording, dy: number): SignRecording {
  const f = (p: Point3): Point3 => [p[0], p[1] + dy, p[2]];
  return mapFrames(r, (fr) => ({ ...fr, rh: mapPts(fr.rh, f) }));
}
/** dominant hand movement shrunk around its first position */
function shrinkMove(r: SignRecording, k: number): SignRecording {
  const first = r.frames.find((f) => f.rh)?.rh?.[0];
  if (!first) return r;
  return mapFrames(r, (fr) => {
    if (!fr.rh) return fr;
    const w = fr.rh[0];
    const d: Point3 = [(w[0] - first[0]) * (1 - k), (w[1] - first[1]) * (1 - k), 0];
    return { ...fr, rh: fr.rh.map((p) => [p[0] - d[0], p[1] - d[1], p[2]] as Point3) };
  });
}

const pct = (a: number, b: number) => `${a}/${b} (${((100 * a) / Math.max(1, b)).toFixed(0)}%)`;

it.runIf(process.env.EVAL)('assessors on real references', () => {
  let self = 0, natural = 0, naturalN = 0, wrong = 0, wrongN = 0, down = 0, downLoc = 0, small = 0, smallMove = 0, smallN = 0;
  const naturalFails: Record<string, number> = {};
  for (const r of recs) {
    if (assess(r, r).passed) self++;
    const variants: [string, SignRecording][] = [['slower', stretch(r, 0.75)], ['faster', stretch(r, 1.35)], ['far+left', camera(r, 0.06, 0.85, 0.004)], ['near+right', camera(r, -0.05, 1.15, 0.004)]];
    for (const [name, v] of variants) {
      naturalN++;
      const fb = assess(v, r);
      if (fb.passed) natural++;
      else naturalFails[name] = (naturalFails[name] ?? 0) + 1;
    }
    for (const o of recs) if (o !== r) { wrongN++; if (assess(o, r).passed) wrong++; }
    const fd = assess(handDown(r, 0.18), r);
    if (!fd.passed) down++;
    if (fd.results.some((x) => x.param === 'location' && !x.ok)) downLoc++;
    const span = r.frames.filter((f) => f.rh).length;
    if (span) {
      smallN++;
      const fs = assess(shrinkMove(r, 0.3), r);
      if (!fs.passed) small++;
      if (fs.results.some((x) => x.param === 'movement' && !x.ok)) smallMove++;
    }
  }
  console.log(`\n${recs.length} reference signs`);
  console.log('self match passes        ', pct(self, recs.length));
  console.log('natural variation passes ', pct(natural, naturalN), naturalFails);
  console.log('wrong sign rejected      ', pct(wrongN - wrong, wrongN));
  console.log('hand too low rejected    ', pct(down, recs.length), 'location flagged', pct(downLoc, recs.length));
  console.log('movement too small rejected', pct(small, smallN), 'movement flagged', pct(smallMove, smallN));
}, 300_000);
