import type { NormFrame } from '../lib/normalize';
import type { Point3 } from '../lib/types';
import { dtw } from './dtw';
import { angleDeg, domFrames, palmCenter, vlen, vsub } from './geometry';
import type { AssessResult } from './types';

/** Palm-centre trajectory (x, y only: depth from a single camera is unreliable). */
export function trajectory(frames: NormFrame[]): Point3[] {
  return domFrames(frames).map((x) => palmCenter(x.h));
}

export function pathLength(t: Point3[]): number {
  let s = 0;
  for (let i = 1; i < t.length; i++) s += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]);
  return s;
}

/** Trajectory relative to its own start, so we compare the shape of the movement, not where it happens. */
const rel = (t: Point3[]) => t.map((p) => [p[0] - t[0][0], p[1] - t[0][1]]);

export const MOVE = {
  /** a sign counts as "static" below this path length (shoulder widths) */
  STATIC: 0.25,
  /** acceptable length ratio attempt/reference */
  SHORT: 0.5,
  LONG: 2.0,
  /** max angle between net displacement directions */
  DIR_DEG: 60,
  /** max mean DTW distance (shoulder widths) */
  DTW: 0.28,
};

function describeDir(v: Point3): string {
  const [x, y] = v;
  if (Math.abs(y) >= Math.abs(x)) return y < 0 ? 'upward' : 'downward';
  return x > 0 ? 'across your body' : 'out to your side';
}

export function assessMovement(attempt: NormFrame[], reference: NormFrame[]): AssessResult {
  const ta = trajectory(attempt);
  const tr = trajectory(reference);
  if (ta.length < 3 || tr.length < 3) return { param: 'movement', ok: false, score: 0, code: 'no-hand', detail: 'dominant hand not visible' };

  const la = pathLength(ta);
  const lr = pathLength(tr);
  const { distance } = dtw(rel(ta), rel(tr));
  const score = Math.max(0, 1 - distance / (2 * MOVE.DTW));

  // static reference sign: just check the learner also held still
  if (lr < MOVE.STATIC) {
    return la < MOVE.STATIC * 2
      ? { param: 'movement', ok: true, score: 1, code: 'ok', detail: 'held still as expected' }
      : { param: 'movement', ok: false, score: 0.3, code: 'should-hold', detail: 'this sign has little movement; hold the hand still' };
  }
  if (la < MOVE.STATIC) return { param: 'movement', ok: false, score: 0.1, code: 'no-movement', detail: 'the hand did not move' };

  const ratio = la / lr;
  if (ratio < MOVE.SHORT)
    return { param: 'movement', ok: false, score, code: 'too-short', detail: `movement too short (${Math.round(ratio * 100)}% of the reference)` };
  if (ratio > MOVE.LONG)
    return { param: 'movement', ok: false, score, code: 'too-long', detail: `movement too big (${Math.round(ratio * 100)}% of the reference)` };

  const da = vsub(ta[ta.length - 1], ta[0]);
  const dr = vsub(tr[tr.length - 1], tr[0]);
  // only meaningful if the reference actually ends somewhere else (not a circle / back-and-forth)
  if (vlen(dr) > 0.4 * lr && vlen(dr) > MOVE.STATIC) {
    const ang = angleDeg([da[0], da[1], 0], [dr[0], dr[1], 0]);
    if (ang > MOVE.DIR_DEG)
      return {
        param: 'movement',
        ok: false,
        score,
        code: 'wrong-direction',
        detail: `move ${describeDir(dr)}, not ${describeDir(da)}`,
        expected: describeDir(dr),
        actual: describeDir(da),
      };
  }
  if (distance > MOVE.DTW) return { param: 'movement', ok: false, score, code: 'shape', detail: 'the path of the movement differs from the reference' };
  return { param: 'movement', ok: true, score, code: 'ok', detail: 'movement matches' };
}
