import { describe, expect, it } from 'vitest';
import { assessHandshape, handFeatures } from './handshape';
import { synthHand } from './testkit';
import type { Point3 } from '../lib/types';

const mirror = (h: Point3[]) => h.map((p) => [-p[0], p[1], p[2]] as Point3);
const rotate = (h: Point3[], deg: number) => {
  const a = (deg * Math.PI) / 180;
  return h.map((p) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]] as Point3);
};
const scale = (h: Point3[], k: number) => h.map((p) => [p[0] * k + 0.3, p[1] * k + 0.2, p[2] * k] as Point3);

describe('handFeatures', () => {
  it('open hand has low curl, fist has high curl', () => {
    const open = handFeatures(synthHand([0, 0, 0], 'camera', 0));
    const fist = handFeatures(synthHand([0, 0, 0], 'camera', 1));
    expect(Math.max(...open.curl.slice(1))).toBeLessThan(0.25);
    expect(Math.min(...fist.curl.slice(1))).toBeGreaterThan(open.curl[1] + 0.3);
  });
});

describe('assessHandshape', () => {
  const open = synthHand([0, 0, 0], 'camera', 0);
  const fist = synthHand([0, 0, 0], 'camera', 1);
  it('matches the same shape regardless of size, rotation and which hand', () => {
    const r = assessHandshape([mirror(rotate(scale(open, 1.7), 25))], [{ hands: [open] }]);
    expect(r.ok).toBe(true);
  });
  it('tells the learner to straighten fingers when they make a fist instead of an open hand', () => {
    const r = assessHandshape([fist], [{ hands: [open] }]);
    expect(r.ok).toBe(false);
    expect(r.code).toMatch(/^bend-|^straighten-/);
    expect(r.tip).toMatch(/Bend|Straighten/);
  });
  it('asks for both hands on a two-handed letter', () => {
    const r = assessHandshape([open], [{ hands: [open, mirror(open)] }]);
    expect(r.code).toBe('use-two-hands');
  });
  it('picks the closest of several samples', () => {
    expect(assessHandshape([fist], [{ hands: [open] }, { hands: [fist] }]).ok).toBe(true);
  });
});
