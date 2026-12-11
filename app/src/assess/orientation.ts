import type { NormFrame } from '../lib/normalize';
import type { Point3 } from '../lib/types';
import { angleDeg, domFrames, medianPoint, palmNormal, vunit } from './geometry';
import type { AssessResult } from './types';

export type Facing = 'the camera' | 'yourself' | 'up' | 'down' | 'outward' | 'inward';

/** Name the dominant direction of a palm normal (normalised right-hand layout). */
export function facingOf(n: Point3): Facing {
  const [x, y, z] = n;
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  if (az >= ax && az >= ay) return z < 0 ? 'the camera' : 'yourself';
  if (ay >= ax) return y < 0 ? 'up' : 'down';
  // x > 0 points toward the signer's left = across the body for the dominant (right) hand
  return x > 0 ? 'inward' : 'outward';
}

/** Angle (degrees) above which the palm orientation counts as wrong. */
export const ORIENTATION_TOL = 50;

function meanNormal(frames: NormFrame[]): Point3 | null {
  // middle half of the sign, where the hand is usually held in its target orientation
  const d = domFrames(frames, 0.25, 0.75);
  return d.length ? vunit(medianPoint(d.map((x) => palmNormal(x.h)))) : null;
}

export function assessOrientation(attempt: NormFrame[], reference: NormFrame[]): AssessResult {
  const a = meanNormal(attempt);
  const r = meanNormal(reference);
  if (!a || !r) return { param: 'orientation', ok: false, score: 0, code: 'no-hand', detail: 'dominant hand not visible' };
  const ang = angleDeg(a, r);
  const ok = ang <= ORIENTATION_TOL;
  const expected = facingOf(r);
  const actual = facingOf(a);
  const score = Math.max(0, 1 - ang / 180);
  if (ok) return { param: 'orientation', ok, score, code: 'ok', detail: `palm faces ${expected} as expected`, expected, actual };
  return {
    param: 'orientation',
    ok,
    score,
    code: expected === actual ? 'tilted' : `faces-${actual.replace(' ', '-')}`,
    detail:
      expected === actual
        ? `palm is tilted ${Math.round(ang)}° from the reference`
        : `palm should face ${expected}, but faces ${actual} (${Math.round(ang)}° off)`,
    expected,
    actual,
  };
}
