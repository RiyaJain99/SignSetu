import { useCallback, useEffect, useRef, useState } from 'react';
import { assess, type Feedback } from '../assess';
import { assessHandshape, type ShapeResult } from '../assess/handshape';
import { loadReference, loadStaticReference, type SignEntry, type StaticReference } from '../data/catalog';
import { normalizeRecording, trimIdle } from './normalize';
import type { Frame, Point3, SignRecording } from './types';
import { useLandmarkStream } from './useLandmarkStream';

export type CheckPhase = 'ready' | 'countdown' | 'recording' | 'checking' | 'holding' | 'done';
export interface CheckOutcome {
  passed: boolean;
  /** true when the sign has no reference yet, so it could not be checked */
  unchecked?: boolean;
  feedback?: Feedback;
  shape?: ShapeResult;
}

const RECORD_MS = 3000;
const HOLD_FRAMES = 15;

/**
 * The same checks as Practice Studio, packaged for reuse (Quiz): keeps the camera open while `enabled`,
 * and `check(sign)` runs the still-handshape hold or the record-then-compare check, resolving with the outcome.
 */
export function useSignCheck(enabled: boolean, holdTimeoutMs = 15000) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<CheckPhase>('ready');
  const [count, setCount] = useState(3);
  const [recSeconds, setRecSeconds] = useState(3);
  const [shape, setShape] = useState<ShapeResult | null>(null);
  const [held, setHeld] = useState(0);

  const hold = useRef<{ ref: StaticReference; streak: number; n: number; code: string; timer: number; last: ShapeResult | null; resolve: (o: CheckOutcome) => void } | null>(null);
  const finishHold = useCallback((passed: boolean) => {
    const h = hold.current;
    if (!h) return;
    clearTimeout(h.timer);
    hold.current = null;
    setPhase('done');
    h.resolve({ passed, shape: h.last ?? undefined });
  }, []);
  const onFrame = useCallback(
    (f: Frame, aspect: number) => {
      const h = hold.current;
      if (!h) return;
      const hands = [f.rh, f.lh].filter((x): x is Point3[] => !!x).map((hd) => hd.map(([x, y, z]) => [x * aspect, y, z] as Point3));
      const r = assessHandshape(hands, h.ref.samples);
      h.streak = r.ok ? h.streak + 1 : 0;
      h.n++;
      h.last = r;
      if (r.code !== h.code || h.n % 4 === 0 || h.streak >= HOLD_FRAMES) {
        h.code = r.code;
        setShape(r);
        setHeld(Math.min(1, h.streak / HOLD_FRAMES));
      }
      if (h.streak >= HOLD_FRAMES) finishHold(true);
    },
    [finishHold],
  );
  useEffect(() => () => clearTimeout(hold.current?.timer), []);
  const { status, error, record } = useLandmarkStream(videoRef, canvasRef, enabled, onFrame);
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const check = useCallback(
    async (sign: SignEntry): Promise<CheckOutcome> => {
      setShape(null);
      setHeld(0);
      const t0 = performance.now();
      while (statusRef.current !== 'live') {
        if (statusRef.current === 'error' || performance.now() - t0 > 30000) return { passed: false, unchecked: true };
        await new Promise((r) => setTimeout(r, 100));
      }
      if (sign.kind === 'static') {
        const ref = await loadStaticReference(sign.id);
        if (!ref?.samples.length) return { passed: false, unchecked: true };
        setPhase('holding');
        return new Promise<CheckOutcome>((resolve) => {
          hold.current = { ref, streak: 0, n: 0, code: '', last: null, resolve, timer: window.setTimeout(() => finishHold(false), holdTimeoutMs) };
        });
      }
      const reference = await loadReference(sign.id);
      if (!reference) return { passed: false, unchecked: true };
      let recordMs = RECORD_MS;
      const active = trimIdle(normalizeRecording(reference));
      if (active.length > 1) recordMs = Math.min(9000, Math.max(RECORD_MS, active[active.length - 1].t - active[0].t + 1500));
      setRecSeconds(Math.round(recordMs / 1000));
      setPhase('countdown');
      for (let n = 3; n > 0; n--) {
        setCount(n);
        await new Promise((r) => setTimeout(r, 1000));
      }
      setPhase('recording');
      const frames = await record(recordMs);
      setPhase('checking');
      const attempt: SignRecording = { schema: 1, gloss: sign.id, kind: 'attempt', source: 'webcam', handedness: 'right', mirrored: false, fps: 30, frames };
      const feedback = assess(attempt, reference);
      setPhase('done');
      return { passed: feedback.passed, feedback };
    },
    [finishHold, holdTimeoutMs, record],
  );

  /** Give up on a hold check early (counts as a miss). */
  const stop = useCallback(() => finishHold(false), [finishHold]);
  const reset = useCallback(() => {
    setPhase('ready');
    setShape(null);
    setHeld(0);
  }, []);

  return { videoRef, canvasRef, status, error, phase, count, recSeconds, shape, held, check, stop, reset };
}
