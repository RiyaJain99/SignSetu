import { describe, expect, it } from 'vitest';
import { assessOrientation, facingOf } from './orientation';
import { palmNormal } from './geometry';
import { seq, synthHand } from './testkit';

describe('palmNormal / facingOf', () => {
  it('a right palm held up toward the camera faces the camera', () => {
    expect(facingOf(palmNormal(synthHand([0, 0, 0], 'camera')))).toBe('the camera');
  });
  it('flat hands face up or down, and the two are opposite', () => {
    const a = facingOf(palmNormal(synthHand([0, 0, 0], 'down')));
    const b = facingOf(palmNormal(synthHand([0, 0, 0], 'up')));
    expect(new Set([a, b])).toEqual(new Set(['up', 'down']));
  });
});

describe('assessOrientation', () => {
  const ref = seq(20, () => synthHand([0, 0.3, 0], 'camera'));
  it('passes for the same orientation', () => {
    expect(assessOrientation(seq(20, () => synthHand([0.1, 0.2, 0], 'camera')), ref).ok).toBe(true);
  });
  it('fails and names the direction for a flat hand', () => {
    const r = assessOrientation(seq(20, () => synthHand([0, 0.3, 0], 'down')), ref);
    expect(r.ok).toBe(false);
    expect(r.expected).toBe('the camera');
    expect(['up', 'down']).toContain(r.actual);
  });
});
