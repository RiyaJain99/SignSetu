import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getLandmarker, toFrame } from '../lib/landmarker';
import { drawFrame } from '../lib/draw';
import { useCamera } from '../lib/useCamera';
import type { Frame, SignRecording } from '../lib/types';
import { SIGNS } from '../data/signs';

type Phase = 'loading' | 'idle' | 'countdown' | 'recording' | 'done';
const RECORD_MS = 3000;
const COUNTDOWN_S = 3;

/**
 * Day-1 capture screen: live skeleton overlay, countdown recording, and JSON
 * export in the shared landmark schema. Used to record learner attempts and
 * our own reference/tuning clips.
 */
export default function Capture() {
  const [params] = useSearchParams();
  const { videoRef, ready, error } = useCamera();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [count, setCount] = useState(COUNTDOWN_S);
  const [fps, setFps] = useState(0);
  const [gloss, setGloss] = useState(params.get('sign') ?? SIGNS[0].id);
  const [handedness, setHandedness] = useState<'right' | 'left'>('right');
  const [recording, setRecording] = useState<SignRecording | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  const phaseRef = useRef<Phase>('loading');
  const framesRef = useRef<Frame[]>([]);
  const startRef = useRef(0);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // detection loop
  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    let stopped = false;
    let lastT = -1;
    let fpsCount = 0;
    let fpsStart = performance.now();
    getLandmarker()
      .then((lm) => {
        if (stopped) return;
        setPhase('idle');
        const loop = () => {
          if (stopped) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState >= 2) {
            const now = performance.now();
            if (now > lastT) {
              lastT = now;
              const res = lm.detectForVideo(v, now);
              const ctx = c.getContext('2d')!;
              if (c.width !== v.videoWidth) {
                c.width = v.videoWidth;
                c.height = v.videoHeight;
              }
              ctx.clearRect(0, 0, c.width, c.height);
              if (phaseRef.current === 'recording') {
                const t = now - startRef.current;
                framesRef.current.push(toFrame(res, t));
              }
              drawFrame(ctx, toFrame(res, 0));
              fpsCount++;
              if (now - fpsStart > 1000) {
                setFps(Math.round((fpsCount * 1000) / (now - fpsStart)));
                fpsCount = 0;
                fpsStart = now;
              }
            }
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
      })
      .catch((e) => setModelError(String(e)));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [ready, videoRef]);

  const start = () => {
    setRecording(null);
    setPhase('countdown');
    let n = COUNTDOWN_S;
    setCount(n);
    const id = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n === 0) {
        clearInterval(id);
        framesRef.current = [];
        startRef.current = performance.now();
        setPhase('recording');
        setTimeout(() => {
          const frames = framesRef.current;
          const dur = frames.length ? frames[frames.length - 1].t : 1;
          setRecording({
            schema: 1,
            gloss,
            kind: 'attempt',
            source: 'webcam',
            handedness,
            mirrored: false,
            fps: Math.round((frames.length * 1000) / Math.max(dur, 1)),
            frames,
          });
          setPhase('done');
        }, RECORD_MS);
      }
    }, 1000);
  };

  const download = () => {
    if (!recording) return;
    const blob = new Blob([JSON.stringify(recording)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${recording.gloss}-${handedness}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handsSeen = recording ? recording.frames.filter((f) => (handedness === 'right' ? f.rh : f.lh)).length : 0;

  return (
    <div className="page">
      <h1>Capture</h1>
      <div className="controls">
        <label>
          Sign{' '}
          <select value={gloss} onChange={(e) => setGloss(e.target.value)} disabled={phase === 'countdown' || phase === 'recording'}>
            {SIGNS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.en} / {s.hi}
              </option>
            ))}
          </select>
        </label>
        <label>
          Dominant hand{' '}
          <select value={handedness} onChange={(e) => setHandedness(e.target.value as 'right' | 'left')}>
            <option value="right">Right</option>
            <option value="left">Left</option>
          </select>
        </label>
      </div>

      <div className="stage">
        {/* displayed mirrored like a selfie; stored landmarks stay unmirrored */}
        <video ref={videoRef} className="mirror" playsInline muted />
        <canvas ref={canvasRef} className="mirror overlay" />
        {phase === 'countdown' && <div className="badge big">{count}</div>}
        {phase === 'recording' && <div className="badge rec">● Recording</div>}
        {phase === 'loading' && !error && !modelError && <div className="badge">Loading model…</div>}
      </div>

      {error && <p className="error">Camera error: {error}. Allow camera access and use https or localhost.</p>}
      {modelError && <p className="error">Model failed to load: {modelError}</p>}

      <div className="controls">
        <button onClick={start} disabled={phase !== 'idle' && phase !== 'done'}>
          {phase === 'done' ? 'Record again' : 'Start (3 s countdown)'}
        </button>
        <span className="muted">{fps} fps</span>
      </div>

      {recording && (
        <div className="card">
          <p>
            Captured <b>{recording.frames.length}</b> frames at ~{recording.fps} fps. Dominant hand visible in{' '}
            <b>{handsSeen}</b> frames.
          </p>
          <button onClick={download}>Download landmarks JSON</button>
        </div>
      )}
    </div>
  );
}
