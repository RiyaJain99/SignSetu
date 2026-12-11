import { describe, expect, it } from 'vitest';
import { normalizeRecording, trimIdle, bodyFrame } from './normalize';
import type { Frame, Point3, SignRecording } from './types';

function pose(cx: number, cy: number, width: number): Point3[] {
  const p: Point3[] = Array.from({ length: 33 }, () => [cx, cy, 0] as Point3);
  // in an unmirrored image the person's LEFT shoulder appears on the image right (larger x)
  p[11] = [cx + width / 2, cy, 0];
  p[12] = [cx - width / 2, cy, 0];
  return p;
}
function hand(x: number, y: number): Point3[] {
  return Array.from({ length: 21 }, (_, i) => [x + i * 0.001, y, 0] as Point3);
}
function rec(frames: Frame[], extra: Partial<SignRecording> = {}): SignRecording {
  return { schema: 1, gloss: 't', kind: 'attempt', source: 'test', handedness: 'right', mirrored: false, fps: 30, frames, ...extra };
}

describe('normalizeRecording', () => {
  it('cancels camera distance (scale) and position', () => {
    const near = rec([{ t: 0, pose: pose(0.5, 0.5, 0.4), rh: hand(0.4, 0.3), lh: null }]);
    const far = rec([{ t: 0, pose: pose(0.3, 0.6, 0.2), rh: hand(0.25, 0.5), lh: null }]);
    const a = normalizeRecording(near)[0].dom![0];
    const b = normalizeRecording(far)[0].dom![0];
    expect(a[0]).toBeCloseTo(b[0], 5);
    expect(a[1]).toBeCloseTo(b[1], 5);
  });

  it('maps a left-handed signer onto the right-handed layout', () => {
    const right = rec([{ t: 0, pose: pose(0.5, 0.5, 0.4), rh: hand(0.4, 0.3), lh: null }]);
    const left = rec([{ t: 0, pose: pose(0.5, 0.5, 0.4), lh: hand(0.6, 0.3), rh: null }], { handedness: 'left' });
    const a = normalizeRecording(right)[0].dom![0];
    const b = normalizeRecording(left)[0].dom![0];
    expect(a[0]).toBeCloseTo(b[0], 5);
    expect(a[1]).toBeCloseTo(b[1], 5);
  });

  it('undoes selfie mirroring', () => {
    const plain = rec([{ t: 0, pose: pose(0.5, 0.5, 0.4), rh: hand(0.4, 0.3), lh: null }]);
    const mirrored = rec([{ t: 0, pose: pose(0.5, 0.5, 0.4), rh: hand(0.6, 0.3), lh: null }], { mirrored: true });
    expect(normalizeRecording(plain)[0].dom![0][0]).toBeCloseTo(normalizeRecording(mirrored)[0].dom![0][0], 5);
  });

  it('returns nothing without a visible body', () => {
    expect(normalizeRecording(rec([{ t: 0, pose: null, rh: null, lh: null }]))).toEqual([]);
    expect(bodyFrame(null)).toBeNull();
  });
});

describe('trimIdle', () => {
  it('removes still frames at both ends', () => {
    const frames: Frame[] = [];
    for (let i = 0; i < 30; i++) {
      const moving = i >= 10 && i < 20;
      const x = moving ? 0.4 + (i - 10) * 0.02 : i < 10 ? 0.4 : 0.6;
      frames.push({ t: i * 33, pose: pose(0.5, 0.5, 0.4), rh: hand(x, 0.3), lh: null });
    }
    const out = trimIdle(normalizeRecording(rec(frames)), 0.02, 0);
    expect(out.length).toBeGreaterThanOrEqual(9);
    expect(out.length).toBeLessThanOrEqual(12);
  });
});
