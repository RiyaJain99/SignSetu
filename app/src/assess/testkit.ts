/** Synthetic landmark builders for assessor unit tests (normalised coordinates). */
import type { NormFrame } from '../lib/normalize';
import type { Point3 } from '../lib/types';

/** Pose with shoulders at y=0 (width 1), eyes -0.9, nose -0.8, mouth -0.65. */
export function synthPose(): Point3[] {
  const p: Point3[] = Array.from({ length: 33 }, () => [0, 0, 0] as Point3);
  p[0] = [0, -0.8, 0];
  p[2] = [0.08, -0.9, 0];
  p[5] = [-0.08, -0.9, 0];
  p[9] = [0.05, -0.65, 0];
  p[10] = [-0.05, -0.65, 0];
  p[11] = [0.5, 0, 0];
  p[12] = [-0.5, 0, 0];
  return p;
}

export type Pose3 = 'camera' | 'down' | 'up';

/**
 * A crude 21-point hand at `at` (wrist position). `facing` sets the palm plane:
 * 'camera' = fingers up, palm toward camera; 'down'/'up' = hand flat.
 * `curl` 0 = open hand, 1 = fist (fingertips pulled back to the palm).
 */
export function synthHand(at: Point3, facing: Pose3 = 'camera', curl = 0): Point3[] {
  // local frame: u = across knuckles (index -> pinky), v = along fingers
  const [u, v]: [Point3, Point3] =
    facing === 'camera' ? [[0.2, 0, 0], [0, -0.3, 0]] : facing === 'down' ? [[0.2, 0, 0], [0, 0, -0.3]] : [[0.2, 0, 0], [0, 0, 0.3]];
  const P = (a: number, b: number): Point3 => [at[0] + u[0] * a + v[0] * b, at[1] + u[1] * a + v[1] * b, at[2] + u[2] * a + v[2] * b];
  const h: Point3[] = [P(0, 0)];
  // thumb 1-4
  for (let i = 1; i <= 4; i++) h.push(P(-0.4 - 0.15 * i * (1 - curl * 0.6), 0.25 * i * (1 - curl * 0.5)));
  // fingers: index(5-8), middle(9-12), ring(13-16), pinky(17-20)
  [0, 0.33, 0.66, 1].forEach((a) => {
    h.push(P(a, 1));
    for (let j = 1; j <= 3; j++) h.push(P(a, 1 + 0.4 * j * (1 - curl * 1.6)));
  });
  return h;
}

export function seq(n: number, hand: (i: number) => Point3[] | null): NormFrame[] {
  return Array.from({ length: n }, (_, i) => ({ t: i * 33, pose: synthPose(), dom: hand(i), nondom: null }));
}
