import type { NormFrame } from '../lib/normalize';
import { HAND, type Point3 } from '../lib/types';

export const vsub = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vcross = (a: Point3, b: Point3): Point3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const vdot = (a: Point3, b: Point3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vlen = (a: Point3) => Math.hypot(a[0], a[1], a[2]);
export const vunit = (a: Point3): Point3 => {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const angleDeg = (a: Point3, b: Point3) => (Math.acos(Math.max(-1, Math.min(1, vdot(vunit(a), vunit(b))))) * 180) / Math.PI;

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function medianPoint(ps: Point3[]): Point3 {
  return [median(ps.map((p) => p[0])), median(ps.map((p) => p[1])), median(ps.map((p) => p[2]))];
}

/** Palm centre: mean of wrist and the index/middle/pinky knuckles. */
export function palmCenter(h: Point3[]): Point3 {
  const ids = [HAND.WRIST, HAND.INDEX_MCP, HAND.MIDDLE_MCP, HAND.PINKY_MCP];
  const s = ids.reduce<Point3>((acc, i) => [acc[0] + h[i][0], acc[1] + h[i][1], acc[2] + h[i][2]], [0, 0, 0]);
  return [s[0] / 4, s[1] / 4, s[2] / 4];
}

/**
 * Unit vector out of the palm (normalised, right-hand layout).
 * Coordinates: x toward the signer's left, y down, z away from the camera.
 * A right palm facing the camera gives roughly [0, 0, -1].
 */
export function palmNormal(h: Point3[]): Point3 {
  const a = vsub(h[HAND.INDEX_MCP], h[HAND.WRIST]);
  const b = vsub(h[HAND.PINKY_MCP], h[HAND.WRIST]);
  const c = vcross(a, b);
  return vunit([-c[0], -c[1], -c[2]]);
}

/** Frames where the dominant hand is visible, sliced to a fraction range of the sign. */
export function domFrames(frames: NormFrame[], from = 0, to = 1): { f: NormFrame; h: Point3[] }[] {
  const vis = frames.filter((f) => f.dom).map((f) => ({ f, h: f.dom! }));
  if (!vis.length) return [];
  const a = Math.floor(vis.length * from);
  const b = Math.max(a + 1, Math.ceil(vis.length * to));
  return vis.slice(a, b);
}
