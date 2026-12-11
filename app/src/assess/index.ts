import { normalizeRecording, trimIdle } from '../lib/normalize';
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

export function tipFor(r: AssessResult): string {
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
  const a = trimIdle(normalizeRecording(attempt));
  const r = trimIdle(normalizeRecording(reference));
  const results = [assessLocation(a, r), assessOrientation(a, r), assessMovement(a, r)];
  const failed = results.filter((x) => !x.ok).sort((x, y) => PRIORITY.indexOf(x.param) - PRIORITY.indexOf(y.param));
  const summary = results.map((x) => `${LABEL[x.param]} ${x.ok ? 'correct' : x.detail.split(' (')[0]}`).join(', ');
  return {
    results,
    passed: failed.length === 0,
    tip: failed.length ? tipFor(failed[0]) : 'Sign matched! Great work.',
    summary,
  };
}
