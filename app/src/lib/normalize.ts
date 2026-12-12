import { POSE, type Frame, type Point3, type SignRecording } from './types';

/**
 * Normalised frame: every point is expressed relative to the shoulder midpoint
 * and divided by shoulder width, so body size and camera distance cancel out.
 * For left-handed signers x is flipped so the dominant hand is always "rh".
 */
export interface NormFrame {
  t: number;
  pose: Point3[] | null;
  /** dominant hand */
  dom: Point3[] | null;
  /** non-dominant hand */
  nondom: Point3[] | null;
}

const sub = (a: Point3, b: Point3): Point3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dist = (a: Point3, b: Point3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export interface BodyFrame {
  origin: Point3;
  scale: number;
}

/** Shoulder midpoint + shoulder width, from one frame's pose. */
export function bodyFrame(pose: Point3[] | null): BodyFrame | null {
  if (!pose) return null;
  const ls = pose[POSE.LEFT_SHOULDER];
  const rs = pose[POSE.RIGHT_SHOULDER];
  if (!ls || !rs) return null;
  const scale = Math.hypot(ls[0] - rs[0], ls[1] - rs[1]);
  if (scale < 1e-4) return null;
  return { origin: [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2, (ls[2] + rs[2]) / 2], scale };
}

/** Median body frame over the recording: stable against single-frame jitter. */
export function medianBodyFrame(frames: Frame[]): BodyFrame | null {
  const bfs = frames.map((f) => bodyFrame(f.pose)).filter((b): b is BodyFrame => !!b);
  if (!bfs.length) return null;
  const med = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  };
  return {
    origin: [med(bfs.map((b) => b.origin[0])), med(bfs.map((b) => b.origin[1])), med(bfs.map((b) => b.origin[2]))],
    scale: med(bfs.map((b) => b.scale)),
  };
}

function normPoints(pts: Point3[] | null, bf: BodyFrame, flipX: boolean): Point3[] | null {
  if (!pts) return null;
  return pts.map((p) => {
    const d = sub(p, bf.origin);
    return [(flipX ? -d[0] : d[0]) / bf.scale, d[1] / bf.scale, d[2] / bf.scale];
  });
}

/**
 * Normalise a whole recording. After this, a right-handed and a left-handed
 * signer, near or far from the camera, produce comparable numbers.
 *
 * Note on mirroring: MediaPipe labels hands from the person's point of view
 * regardless of whether the image was mirrored, but x coordinates are flipped
 * in a mirrored image. We undo mirroring so x always increases toward the
 * signer's LEFT side (as seen in an unmirrored camera image).
 */
export function normalizeRecording(rec: SignRecording): NormFrame[] {
  const bf = medianBodyFrame(rec.frames);
  if (!bf) return [];
  const left = rec.handedness === 'left';
  // flip if exactly one of (mirrored, left-handed) is true
  const flipX = rec.mirrored !== left;
  return rec.frames.map((f) => ({
    t: f.t,
    pose: normPoints(f.pose, bf, flipX),
    dom: normPoints(left ? f.lh : f.rh, bf, flipX),
    nondom: normPoints(left ? f.rh : f.lh, bf, flipX),
  }));
}

/**
 * Per-frame motion energy of the dominant wrist. The wrist track is smoothed
 * (moving average over `win` frames) first, so landmark jitter from a webcam
 * is not mistaken for movement.
 */
export function motionEnergy(frames: NormFrame[], win = 5): number[] {
  const w = frames.map((f) => f.dom?.[0] ?? null);
  const smooth = w.map((p, i) => {
    if (!p) return null;
    let n = 0;
    const s: Point3 = [0, 0, 0];
    for (let j = Math.max(0, i - (win >> 1)); j <= Math.min(w.length - 1, i + (win >> 1)); j++) {
      const q = w[j];
      if (!q) continue;
      s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++;
    }
    return [s[0] / n, s[1] / n, s[2] / n] as Point3;
  });
  return smooth.map((b, i) => {
    const a = i > 0 ? smooth[i - 1] : null;
    return a && b ? dist(a, b) : 0;
  });
}

/**
 * Drop idle frames at the start and end: keep from the first frame where the
 * dominant hand is visible and moving to the last such frame (plus padding).
 */
export function trimIdle(frames: NormFrame[], threshold = 0.02, pad = 3): NormFrame[] {
  const e = motionEnergy(frames);
  const active = frames.map((f, i) => !!f.dom && e[i] > threshold);
  const first = active.indexOf(true);
  const last = active.lastIndexOf(true);
  if (first < 0) return frames.filter((f) => !!f.dom);
  return frames.slice(Math.max(0, first - pad), Math.min(frames.length, last + pad + 1));
}

/** Palm height (shoulder widths below the shoulder line, about mid-chest) above which the dominant hand counts as signing rather than rising from or dropping to rest. */
export const REST_Y = 0.6;

/**
 * Cut the "raise the hand from rest" and "drop it back" parts, keeping only the sign itself.
 * Reference videos start and end with the hands down by the waist, but a learner in front of a webcam
 * often starts with the hand already up, so comparing those parts unfairly fails location and movement.
 * Signs made low (hand above REST_Y for under a third of the time) are left unchanged.
 */
export function trimRest(frames: NormFrame[], minShare = 0.3): NormFrame[] {
  const raised = frames.map((f) => {
    if (!f.dom) return false;
    const h = f.dom;
    const y = (h[0][1] + h[5][1] + h[9][1] + h[17][1]) / 4;
    return y < REST_Y;
  });
  const n = raised.filter(Boolean).length;
  if (n < 5 || n < minShare * frames.filter((f) => f.dom).length) return frames;
  return frames.slice(raised.indexOf(true), raised.lastIndexOf(true) + 1);
}
