import { describe, expect, it } from 'vitest';
import { dtw } from './dtw';
import { assessMovement } from './movement';
import { seq, synthHand } from './testkit';

describe('dtw', () => {
  it('is zero for a time-stretched copy', () => {
    const a = [[0], [1], [2], [3]];
    const b = [[0], [0], [1], [1], [2], [2], [3], [3]];
    expect(dtw(a, b, null).distance).toBeCloseTo(0, 6);
  });
  it('grows with offset', () => {
    expect(dtw([[0], [1]], [[1], [2]], null).distance).toBeGreaterThan(0.5);
  });
});

describe('assessMovement', () => {
  // reference: hand moves down 1 shoulder width over 30 frames
  const ref = seq(30, (i) => synthHand([0, -0.3 + i / 29, 0]));
  it('accepts the same movement done slower', () => {
    expect(assessMovement(seq(45, (i) => synthHand([0.05, -0.3 + i / 44, 0])), ref).ok).toBe(true);
  });
  it('flags a movement that is too short', () => {
    expect(assessMovement(seq(30, (i) => synthHand([0, -0.3 + (0.35 * i) / 29, 0])), ref).code).toBe('too-short');
  });
  it('flags the wrong direction', () => {
    const r = assessMovement(seq(30, (i) => synthHand([0, 0.7 - i / 29, 0])), ref);
    expect(r.code).toBe('wrong-direction');
    expect(r.expected).toBe('downward');
  });
  it('flags no movement', () => {
    expect(assessMovement(seq(30, () => synthHand([0, 0, 0])), ref).code).toBe('no-movement');
  });
  it('accepts holding still for a static sign', () => {
    const still = seq(20, () => synthHand([0, 0, 0]));
    expect(assessMovement(still, still).ok).toBe(true);
  });
});
