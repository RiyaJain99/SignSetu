import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { drawFrame } from './draw';
import { getLandmarker, toFrame } from './landmarker';
import type { Frame } from './types';

export type StreamStatus = 'off' | 'starting' | 'live' | 'error';

/**
 * Opens the camera into `videoRef`, runs MediaPipe on every frame and draws the
 * skeleton on `canvasRef` while `enabled` is true. `record(ms)` collects frames.
 */
export function useLandmarkStream(
  videoRef: RefObject<HTMLVideoElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  enabled: boolean,
  /** called with every detected frame; aspect = video width / height */
  onFrame?: (f: Frame, aspect: number) => void,
) {
  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);
  const [status, setStatus] = useState<StreamStatus>('off');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<{ frames: Frame[]; start: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      setStatus('off');
      return;
    }
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    setStatus('starting');
    setError(null);
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (stopped) return;
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        const lm = await getLandmarker();
        if (stopped) return;
        setStatus('live');
        let lastT = -1;
        const loop = () => {
          if (stopped) return;
          const c = canvasRef.current;
          if (c && v.readyState >= 2) {
            const now = performance.now();
            if (now > lastT) {
              lastT = now;
              const res = lm.detectForVideo(v, now);
              if (c.width !== v.videoWidth) {
                c.width = v.videoWidth;
                c.height = v.videoHeight;
              }
              const ctx = c.getContext('2d')!;
              ctx.clearRect(0, 0, c.width, c.height);
              const rec = recRef.current;
              const f = toFrame(res, rec ? now - rec.start : 0);
              if (rec) rec.frames.push(f);
              onFrameRef.current?.(f, v.videoWidth / (v.videoHeight || 1));
              drawFrame(ctx, f, { pose: '#FBF6EE', left: '#F5E4D3', right: '#C84B31', lineWidth: 4 });
            }
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (e) {
        if (!stopped) {
          setError(e instanceof Error ? e.message : String(e));
          setStatus('error');
        }
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [enabled, videoRef, canvasRef]);

  const record = useCallback(
    (ms: number) =>
      new Promise<Frame[]>((resolve) => {
        recRef.current = { frames: [], start: performance.now() };
        setTimeout(() => {
          const frames = recRef.current?.frames ?? [];
          recRef.current = null;
          resolve(frames);
        }, ms);
      }),
    [],
  );

  return { status, error, record };
}
