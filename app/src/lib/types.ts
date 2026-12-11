/**
 * Shared landmark format used by the browser app AND the Python tools
 * (tools/extract_landmarks.py). Keep both in sync. See docs/landmark-schema.md.
 */

/** [x, y, z] in MediaPipe normalised image coords (x,y in 0..1, z relative depth). */
export type Point3 = [number, number, number];

/** One captured video frame. Missing parts are null (not detected). */
export interface Frame {
  /** milliseconds since the start of the recording */
  t: number;
  /** 33 pose landmarks */
  pose: Point3[] | null;
  /** 21 landmarks of the signer's LEFT hand (MediaPipe's left/right is from the person's view) */
  lh: Point3[] | null;
  /** 21 landmarks of the signer's RIGHT hand */
  rh: Point3[] | null;
}

export interface SignRecording {
  schema: 1;
  /** sign id, e.g. "mother" */
  gloss: string;
  /** "reference" (from ISLRTC/INCLUDE video) or "attempt" (learner) */
  kind: 'reference' | 'attempt';
  /** where it came from: video URL / file name / "webcam" */
  source: string;
  /** signer's dominant hand */
  handedness: 'right' | 'left';
  /** true if frames were mirrored horizontally (selfie view) at capture */
  mirrored: boolean;
  fps: number;
  frames: Frame[];
}

/** Pose landmark indices we use (MediaPipe Pose). */
export const POSE = {
  NOSE: 0,
  LEFT_EYE: 2,
  RIGHT_EYE: 5,
  MOUTH_LEFT: 9,
  MOUTH_RIGHT: 10,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
} as const;

/** Hand landmark indices (MediaPipe Hands). */
export const HAND = {
  WRIST: 0,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_TIP: 12,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_TIP: 20,
} as const;
