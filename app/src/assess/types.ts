export type Param = 'handshape' | 'orientation' | 'location' | 'movement';

/** Output of one parameter assessor. */
export interface AssessResult {
  param: Param;
  /** true if within tolerance of the reference */
  ok: boolean;
  /** 0 = very wrong, 1 = matches reference */
  score: number;
  /** short machine-readable code, used by the feedback engine to pick a tip */
  code: string;
  /** human-readable detail (English), e.g. "expected chin, got chest" */
  detail: string;
  /** what the reference does / what the learner did (labels), for tips */
  /** 'other' when the result is about the non-dominant hand (two-handed signs) */
  hand?: 'main' | 'other';
  expected?: string;
  actual?: string;
}
