import { FilesetResolver, HolisticLandmarker, type HolisticLandmarkerResult, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { Frame, Point3 } from './types';

// Wasm is served from /public/mediapipe (copied by copy-mediapipe.mjs). The model
// (~13 MB) is fetched from Google storage; later we can bundle it in /public too.
const WASM_URL = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task';

let instance: Promise<HolisticLandmarker> | null = null;

/** Lazily create a single shared HolisticLandmarker in VIDEO mode. */
export function getLandmarker(): Promise<HolisticLandmarker> {
  if (!instance) {
    instance = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
      const make = (delegate: 'GPU' | 'CPU') =>
        HolisticLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate },
          runningMode: 'VIDEO',
        });
      try {
        return await make('GPU');
      } catch {
        return await make('CPU');
      }
    })();
    instance.catch(() => (instance = null));
  }
  return instance;
}

const toPts = (lms: NormalizedLandmark[][] | undefined): Point3[] | null => {
  const first = lms?.[0];
  return first && first.length ? first.map((l) => [l.x, l.y, l.z] as Point3) : null;
};

/** Convert a MediaPipe result into our storage Frame (face mesh is dropped). */
export function toFrame(res: HolisticLandmarkerResult, t: number): Frame {
  return {
    t,
    pose: toPts(res.poseLandmarks),
    lh: toPts(res.leftHandLandmarks),
    rh: toPts(res.rightHandLandmarks),
  };
}
