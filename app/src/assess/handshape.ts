/**
 * Handshape check for still signs (alphabet, numbers) and key frames of words.
 * Features are invariant to hand size, position, rotation and left/right mirroring:
 *  - curl of each finger (sum of joint bend angles, 0 = straight, ~1 = fully bent)
 *  - spread between neighbouring fingers
 *  - thumb tip position relative to the palm
 * Two-handed shapes also compare how many hands are used and whether they touch.
 */
import type { Point3 } from '../lib/types';
import { angleDeg, vsub } from './geometry';

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Finger = (typeof FINGERS)[number];
const CHAINS: number[][] = [
  [1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [0, 9, 10, 11, 12],
  [0, 13, 14, 15, 16],
  [0, 17, 18, 19, 20],
];

export interface HandFeatures {
  curl: number[]; // 5 values, per finger
  spread: number[]; // 3 values: index-middle, middle-ring, ring-pinky (degrees / 30)
  thumbToIndex: number; // thumb tip to index knuckle, in palm sizes
  thumbTips: number[]; // thumb tip to the other 4 fingertips, in palm sizes (tells C / O / S apart)
  point: [number, number]; // which way the hand points (wrist -> middle knuckle), |x| so mirroring doesn't matter
}

const palmSize = (h: Point3[]) => Math.hypot(h[9][0] - h[0][0], h[9][1] - h[0][1], h[9][2] - h[0][2]) || 1;
const d = (a: Point3, b: Point3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export function handFeatures(h: Point3[]): HandFeatures {
  const curl = CHAINS.map((c) => {
    let bend = 0;
    for (let i = 1; i < c.length - 1; i++) bend += angleDeg(vsub(h[c[i]], h[c[i - 1]]), vsub(h[c[i + 1]], h[c[i]]));
    return bend / (c.length === 4 ? 120 : 200);
  });
  const dir = (mcp: number, tip: number) => vsub(h[tip], h[mcp]);
  const spread = [
    angleDeg(dir(5, 8), dir(9, 12)),
    angleDeg(dir(9, 12), dir(13, 16)),
    angleDeg(dir(13, 16), dir(17, 20)),
  ].map((a) => a / 30);
  const ps = palmSize(h);
  const px = h[9][0] - h[0][0];
  const py = h[9][1] - h[0][1];
  const pl = Math.hypot(px, py) || 1;
  return {
    curl,
    spread,
    thumbToIndex: d(h[4], h[5]) / ps,
    thumbTips: [8, 12, 16, 20].map((t) => d(h[4], h[t]) / ps),
    point: [Math.abs(px) / pl, py / pl],
  };
}

export interface ShapeSample {
  /** 1 or 2 hands, raw landmarks (any order) */
  hands: Point3[][];
}

export interface ShapeResult {
  ok: boolean;
  /** 0..1 */
  score: number;
  code: string;
  tip: string;
  /** per finger of the main hand: true if within tolerance */
  fingers: boolean[];
}

/** Max curl difference per finger that still counts as the same shape. */
export const CURL_TOL = 0.38;
const W_TIPS = 0.3;
const W_POINT = 1;
/** Max summed thumb-to-fingertip difference, and pointing difference, still counted as the same shape. */
const TIPS_TOL = 1.2;
const POINT_TOL = 0.6;

function handsTouch(a: Point3[], b: Point3[]): boolean {
  const s = (palmSize(a) + palmSize(b)) / 2;
  let m = Infinity;
  for (const p of a) for (const q of b) m = Math.min(m, d(p, q));
  return m < 0.35 * s;
}

function diffHand(a: HandFeatures, r: HandFeatures) {
  const curl = a.curl.map((v, i) => v - r.curl[i]);
  const spread = a.spread.map((v, i) => v - r.spread[i]);
  const tips = a.thumbTips.reduce((s, v, i) => s + Math.abs(v - r.thumbTips[i]), 0);
  const point = Math.hypot(a.point[0] - r.point[0], a.point[1] - r.point[1]);
  const cost =
    curl.reduce((s, v) => s + Math.abs(v), 0) + 0.4 * spread.reduce((s, v) => s + Math.abs(v), 0) + 0.5 * Math.abs(a.thumbToIndex - r.thumbToIndex) + W_TIPS * tips + W_POINT * point;
  return { curl, spread, cost, tips, point };
}

/** Compare a live attempt (1 or 2 hands) with one reference sample. */
function compareSample(attempt: Point3[][], ref: Point3[][]) {
  const A = attempt.map(handFeatures);
  const R = ref.map(handFeatures);
  if (A.length !== R.length) return { cost: Infinity, handCount: true as const, diffs: [] as ReturnType<typeof diffHand>[], touch: true };
  if (A.length === 1) {
    const x = diffHand(A[0], R[0]);
    return { cost: x.cost, handCount: false as const, diffs: [x], touch: true };
  }
  // two hands: try both pairings (we don't rely on left/right labels)
  const p1 = [diffHand(A[0], R[0]), diffHand(A[1], R[1])];
  const p2 = [diffHand(A[0], R[1]), diffHand(A[1], R[0])];
  const c1 = p1[0].cost + p1[1].cost;
  const c2 = p2[0].cost + p2[1].cost;
  const diffs = c1 <= c2 ? p1 : p2;
  const touch = handsTouch(attempt[0], attempt[1]) === handsTouch(ref[0], ref[1]);
  return { cost: Math.min(c1, c2) + (touch ? 0 : 1), handCount: false as const, diffs, touch };
}

/** Compare against all reference samples of a sign and explain the closest one. */
export function assessHandshape(attempt: Point3[][], samples: ShapeSample[]): ShapeResult {
  if (!attempt.length) return { ok: false, score: 0, code: 'no-hand', tip: 'Show your hand clearly in the mirror.', fingers: [] };
  const best = samples.map((s) => ({ s, c: compareSample(attempt, s.hands) })).sort((a, b) => a.c.cost - b.c.cost)[0];
  if (!best) return { ok: false, score: 0, code: 'no-reference', tip: 'No reference for this sign yet.', fingers: [] };
  if (best.c.handCount) {
    const two = samples.some((s) => s.hands.length === 2);
    return two
      ? { ok: false, score: 0.2, code: 'use-two-hands', tip: 'This sign uses both hands. Show both in the mirror.', fingers: [] }
      : { ok: false, score: 0.2, code: 'use-one-hand', tip: 'Use just one hand for this sign.', fingers: [] };
  }
  // worst finger across hands
  let worst = { hand: 0, finger: 0, v: 0 };
  best.c.diffs.forEach((x, hi) => x.curl.forEach((v, fi) => Math.abs(v) > Math.abs(worst.v) && (worst = { hand: hi, finger: fi, v })));
  const fingers = best.c.diffs[0].curl.map((v) => Math.abs(v) <= CURL_TOL);
  const score = Math.max(0, 1 - best.c.cost / 4);
  if (Math.abs(worst.v) > CURL_TOL) {
    const name = FINGERS[worst.finger];
    const which = best.c.diffs.length === 2 ? (worst.hand === 0 ? 'one hand' : 'the other hand') : '';
    const verb = worst.v > 0 ? 'Straighten' : 'Bend';
    return { ok: false, score, code: `${worst.v > 0 ? 'straighten' : 'bend'}-${name}`, tip: `${verb} your ${name}${name === 'thumb' ? '' : ' finger'}${which ? ` on ${which}` : ''}.`, fingers };
  }
  if (best.c.diffs.some((x) => x.point > POINT_TOL))
    return { ok: false, score, code: 'point', tip: 'Turn your hand so it points the same way as the picture.', fingers };
  if (best.c.diffs.some((x) => x.tips > TIPS_TOL)) return { ok: false, score, code: 'thumb', tip: 'Check where your thumb touches your fingers, like the picture.', fingers };
  if (!best.c.touch) return { ok: false, score, code: 'touch', tip: 'Check whether your hands should touch, like the picture.', fingers };
  const spreadOff = best.c.diffs.some((x) => x.spread.some((v) => Math.abs(v) > 0.8));
  if (spreadOff) return { ok: false, score, code: 'spread', tip: 'Close, check how far apart your fingers are.', fingers };
  return { ok: true, score, code: 'ok', tip: 'Handshape matched!', fingers };
}
