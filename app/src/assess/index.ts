import { normalizeRecording, trimIdle, trimRest, type NormFrame } from '../lib/normalize';
import type { Point3 } from '../lib/types';
import { domFrames, palmCenter } from './geometry';
import type { SignRecording } from '../lib/types';
import { assessLocation } from './location';
import { assessMovement } from './movement';
import { assessOrientation } from './orientation';
import type { AssessResult } from './types';

export type { AssessResult } from './types';

export interface Feedback {
  results: AssessResult[];
  passed: boolean;
  /** one short, prioritised tip for the learner */
  tip: string;
  /** e.g. "location correct, movement too short" */
  summary: string;
}

const LABEL: Record<AssessResult['param'], string> = {
  handshape: 'handshape',
  orientation: 'palm',
  location: 'position',
  movement: 'movement',
};

/** Order in which errors are reported: fix where the hand is before how it moves. */
const PRIORITY: AssessResult['param'][] = ['location', 'handshape', 'orientation', 'movement'];

const flip = (pts: Point3[] | null) => pts?.map((p) => [-p[0], p[1], p[2]] as Point3) ?? null;
/** View the recording from the other hand: non-dominant becomes "dom", mirrored into the right-hand layout. */
export function swapHands(frames: NormFrame[]): NormFrame[] {
  return frames.map((f) => ({ t: f.t, pose: flip(f.pose), dom: flip(f.nondom), nondom: flip(f.dom) }));
}

/**
 * A sign is two-handed if the reference's other hand is visible most of the time and is raised to chest height or above
 * for most of the sign. (Path length alone is not used: landmark jitter makes a resting hand look like it moves,
 * which wrongly marked one-handed signs such as Budget as two-handed and failed learners whose other hand was down.)
 */
export function isTwoHanded(ref: NormFrame[]): boolean {
  const vis = ref.filter((f) => f.nondom).length / Math.max(1, ref.length);
  if (vis < 0.6) return false;
  const other = domFrames(swapHands(ref)).map((x) => palmCenter(x.h));
  return other.length > 0 && other.filter((p) => p[1] < 0.75).length / other.length > 0.5; // chest height or above
}

/** Short chip label for a result, e.g. "LOCATION" or "OTHER HAND · LOCATION". */
export const resultLabel = (r: AssessResult) => `${r.hand === 'other' ? 'OTHER HAND · ' : ''}${r.param.toUpperCase()}`;

export function tipFor(r: AssessResult): string {
  const t = tipText(r);
  return r.hand === 'other' ? `Your other hand: ${t.charAt(0).toLowerCase()}${t.slice(1)}` : t;
}

function tipText(r: AssessResult): string {
  if (r.code === 'no-hand' || r.code === 'no-body') return 'Step back so your face, chest and both hands are in the mirror.';
  switch (r.param) {
    case 'location':
      return r.expected ? `Move your hand to your ${r.expected} (it was at your ${r.actual}).` : 'Check where your hand starts and ends.';
    case 'orientation':
      return r.code === 'tilted' ? 'Close, but turn your palm a little more like the picture.' : `Turn your palm to face ${r.expected}.`;
    case 'movement':
      if (r.code === 'too-short') return 'Make the movement a little bigger.';
      if (r.code === 'too-long') return 'Make the movement smaller and calmer.';
      if (r.code === 'wrong-direction') return `Move ${r.expected}.`;
      if (r.code === 'no-movement') return 'This sign moves: follow the path shown in the picture.';
      if (r.code === 'should-hold') return 'Hold your hand still for this sign.';
      return 'Follow the path of the movement more closely.';
    case 'handshape':
      return 'Check your finger shape against the picture.';
  }
}

/** Run every available assessor and turn the results into one tip. */
export function assess(attempt: SignRecording, reference: SignRecording): Feedback {
  const a = trimRest(trimIdle(normalizeRecording(attempt)));
  const r = trimRest(trimIdle(normalizeRecording(reference)));
  const results: AssessResult[] = [assessLocation(a, r), assessOrientation(a, r), assessMovement(a, r)].map((x) => ({ ...x, hand: 'main' as const }));
  if (isTwoHanded(r)) {
    const a2 = swapHands(a);
    const r2 = swapHands(r);
    for (const x of [assessLocation(a2, r2), assessOrientation(a2, r2), assessMovement(a2, r2)]) results.push({ ...x, hand: 'other', detail: `other hand: ${x.detail}` });
  }
  const failed = results.filter((x) => !x.ok).sort((x, y) => PRIORITY.indexOf(x.param) - PRIORITY.indexOf(y.param));
  const summary = results.map((x) => `${x.hand === 'other' ? 'other hand ' : ''}${LABEL[x.param]} ${x.ok ? 'correct' : x.detail.split(' (')[0]}`).join(', ');
  return {
    results,
    passed: failed.length === 0,
    tip: failed.length ? tipFor(failed[0]) : 'Sign matched! Great work.',
    summary,
  };
}
