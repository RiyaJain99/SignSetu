import { POSE, type Frame } from './types';

export type Framing = 'ok' | 'no-body' | 'too-close' | 'no-hands';

/** Shoulders must sit inside the picture, a little above the bottom edge, so hands at chest or stomach height are seen. */
const BOTTOM = 0.85;
/** Shoulder width as a share of the picture width: above this the person is too close to see both hands move. */
const MAX_SHOULDER_WIDTH = 0.6;

/**
 * Is the learner framed well enough to check a moving sign? Needs face, both shoulders and at least one hand.
 * MediaPipe guesses off-screen shoulders, so we check that they are actually inside the picture.
 */
export function framingOf(f: Frame): Framing {
  const p = f.pose;
  if (!p) return 'no-body';
  const ls = p[POSE.LEFT_SHOULDER];
  const rs = p[POSE.RIGHT_SHOULDER];
  const inside = (q: number[]) => q[0] > 0.02 && q[0] < 0.98 && q[1] > 0.02 && q[1] < BOTTOM;
  if (!inside(ls) || !inside(rs)) return 'too-close';
  if (Math.abs(ls[0] - rs[0]) > MAX_SHOULDER_WIDTH) return 'too-close';
  if (!f.lh && !f.rh) return 'no-hands';
  return 'ok';
}

export const FRAMING_TIP: Record<Framing, string> = {
  ok: 'Good, you are in frame.',
  'no-body': 'Sit so your face and shoulders are in the mirror.',
  'too-close': 'Sit back a little: both shoulders and your chest need to be in the mirror.',
  'no-hands': 'Raise your hands to chest height so the mirror can see them.',
};
