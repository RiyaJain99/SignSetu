import { describe, expect, it } from 'vitest';
import { assessLocation, zoneOf } from './location';
import { seq, synthHand } from './testkit';

const marks = { eyeY: -0.9, noseY: -0.8, mouthY: -0.65 };

describe('zoneOf', () => {
  it('names body zones from top to bottom', () => {
    expect(zoneOf([0, -1.5, 0], marks)).toBe('above head');
    expect(zoneOf([0, -1.1, 0], marks)).toBe('forehead');
    expect(zoneOf([0, -0.6, 0], marks)).toBe('mouth/chin');
    expect(zoneOf([0, 0.3, 0], marks)).toBe('chest');
    expect(zoneOf([0, 1.0, 0], marks)).toBe('stomach');
  });
});

describe('assessLocation', () => {
  const chin = seq(20, () => synthHand([0, -0.45, 0]));
  it('passes when the hand is where the reference is', () => {
    const r = assessLocation(seq(20, () => synthHand([0.05, -0.43, 0])), chin);
    expect(r.ok).toBe(true);
  });
  it('says the hand is too low when signed at the chest', () => {
    const r = assessLocation(seq(20, () => synthHand([0, 0.35, 0])), chin);
    expect(r.ok).toBe(false);
    expect(r.code).toMatch(/too-low/);
  });
  it('checks start and end separately', () => {
    const moving = seq(20, (i) => synthHand([0, i < 10 ? -0.45 : 0.4, 0]));
    const r = assessLocation(chin, moving);
    expect(r.ok).toBe(false);
    expect(r.code).toMatch(/^end-/);
  });
  it('reports a missing hand', () => {
    expect(assessLocation(seq(10, () => null), chin).code).toBe('no-hand');
  });
});
