import type { NormFrame } from '../lib/normalize';
import { POSE, type Point3 } from '../lib/types';
import { domFrames, median, medianPoint, palmCenter } from './geometry';
import type { AssessResult } from './types';

export type Zone = 'above head' | 'forehead' | 'eyes' | 'nose' | 'mouth/chin' | 'neck' | 'chest' | 'stomach' | 'below waist';
const ZONE_ORDER: Zone[] = ['above head', 'forehead', 'eyes', 'nose', 'mouth/chin', 'neck', 'chest', 'stomach', 'below waist'];

interface BodyMarks {
  eyeY: number;
  noseY: number;
  mouthY: number;
}

/** Median y of face landmarks (normalised coords; shoulders are at y = 0, unit = shoulder width). */
export function bodyMarks(frames: NormFrame[]): BodyMarks | null {
  const ps = frames.map((f) => f.pose).filter((p): p is Point3[] => !!p);
  if (!ps.length) return null;
  return {
    eyeY: median(ps.map((p) => (p[POSE.LEFT_EYE][1] + p[POSE.RIGHT_EYE][1]) / 2)),
    noseY: median(ps.map((p) => p[POSE.NOSE][1])),
    mouthY: median(ps.map((p) => (p[POSE.MOUTH_LEFT][1] + p[POSE.MOUTH_RIGHT][1]) / 2)),
  };
}

/** Vertical body zone for a point. */
export function zoneOf(p: Point3, m: BodyMarks): Zone {
  const y = p[1];
  const face = m.mouthY - m.eyeY; // eye-to-mouth distance, ~0.25 shoulder widths
  if (y < m.eyeY - 1.6 * face) return 'above head';
  if (y < m.eyeY - 0.35 * face) return 'forehead';
  if (y < (m.eyeY + m.noseY) / 2) return 'eyes';
  if (y < (m.noseY + m.mouthY) / 2) return 'nose';
  if (y < m.mouthY + 0.8 * face) return 'mouth/chin';
  if (y < -0.05) return 'neck';
  if (y < 0.75) return 'chest';
  if (y < 1.5) return 'stomach';
  return 'below waist';
}

export function sideOf(p: Point3): 'centre' | 'dominant side' | 'other side' {
  // x > 0 is toward the signer's left (the non-dominant side after normalisation)
  if (p[0] < -0.7) return 'dominant side';
  if (p[0] > 0.7) return 'other side';
  return 'centre';
}

/** Distance (in shoulder widths) below which a location counts as correct. */
export const LOCATION_TOL = 0.55;

function phase(frames: NormFrame[], from: number, to: number) {
  const d = domFrames(frames, from, to);
  return d.length ? medianPoint(d.map((x) => palmCenter(x.h))) : null;
}

/**
 * Compare where the dominant hand is at the start and end of the sign
 * against the reference. Reports the worse of the two.
 */
export function assessLocation(attempt: NormFrame[], reference: NormFrame[]): AssessResult {
  const mA = bodyMarks(attempt);
  const mR = bodyMarks(reference);
  if (!mA || !mR) return { param: 'location', ok: false, score: 0, code: 'no-body', detail: 'body not visible' };

  const checks = (['start', 'end'] as const).map((which) => {
    const [from, to] = which === 'start' ? [0, 0.25] : [0.75, 1];
    const a = phase(attempt, from, to);
    const r = phase(reference, from, to);
    if (!a || !r) return null;
    const d = Math.hypot(a[0] - r[0], a[1] - r[1]);
    return { which, a, r, d, za: zoneOf(a, mA), zr: zoneOf(r, mR), sa: sideOf(a), sr: sideOf(r) };
  });
  const valid = checks.filter((c): c is NonNullable<typeof c> => !!c);
  if (!valid.length) return { param: 'location', ok: false, score: 0, code: 'no-hand', detail: 'dominant hand not visible' };

  const worst = valid.reduce((w, c) => (c.d > w.d ? c : w));
  const score = Math.max(0, 1 - worst.d / (2 * LOCATION_TOL));
  const ok = worst.d <= LOCATION_TOL;
  if (ok) return { param: 'location', ok, score, code: 'ok', detail: `hand at ${worst.zr} as expected`, expected: worst.zr, actual: worst.za };

  let code = 'off';
  if (worst.za !== worst.zr) code = ZONE_ORDER.indexOf(worst.za) > ZONE_ORDER.indexOf(worst.zr) ? 'too-low' : 'too-high';
  else if (worst.sa !== worst.sr) code = 'wrong-side';
  const exp = worst.sr === 'centre' ? worst.zr : `${worst.zr}, ${worst.sr}`;
  const act = worst.sa === 'centre' ? worst.za : `${worst.za}, ${worst.sa}`;
  return {
    param: 'location',
    ok,
    score,
    code: `${worst.which}-${code}`,
    detail: `at the ${worst.which} the hand should be at ${exp}, but was at ${act}`,
    expected: exp,
    actual: act,
  };
}
