import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';
import { LESSONS, lessonById, type Lesson } from '../data/lessons';
import { assess, type Feedback } from '../assess';
import { recordAttempt } from '../lib/progress';
import type { SignRecording } from '../lib/types';
import { useLandmarkStream } from '../lib/useLandmarkStream';

type Phase = 'idle' | 'camera' | 'countdown' | 'recording' | 'checking' | 'result';
const RECORD_MS = 3000;

const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change disabled:opacity-60';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-paper-parchment text-ink-coffee border-2 border-ink-coffee px-gutter-lg py-gutter-md rounded-none font-label hover:bg-paper-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change';

const refCache = new Map<string, Promise<SignRecording | null>>();
function loadReference(id: string) {
  if (!refCache.has(id)) {
    refCache.set(
      id,
      fetch(`${import.meta.env.BASE_URL}references/${id}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<SignRecording>) : null))
        .catch(() => null),
    );
  }
  return refCache.get(id)!;
}

/** Practice Studio: the team's design, with the circular "live mirror" wired to the camera + assessors. */
export default function PracticeStudio() {
  const [params] = useSearchParams();
  const lesson = lessonById(params.get('sign'));
  // keyed by sign so switching signs resets the camera and feedback
  return <Studio key={lesson.id} lesson={lesson} />;
}

function Studio({ lesson }: { lesson: Lesson }) {
  const { mode } = useMode();
  const navigate = useNavigate();
  const idx = LESSONS.indexOf(lesson);
  const next = LESSONS[(idx + 1) % LESSONS.length];
  const order = `${String(idx + 1).padStart(2, '0')} OF ${String(LESSONS.length).padStart(2, '0')}`;

  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState(3);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showTip, setShowTip] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraOn = phase !== 'idle';
  const { status, error, record } = useLandmarkStream(videoRef, canvasRef, cameraOn);

  const pick = (id: string) => {
    navigate(`/practice?sign=${id}`);
    document.getElementById('practice-stage')?.scrollIntoView({ behavior: 'smooth' });
  };

  const check = async () => {
    setFeedback(null);
    setMessage(null);
    if (phase === 'idle') setPhase('camera');
    // wait for the camera to come up
    const t0 = performance.now();
    while (statusRef.current !== 'live') {
      if (statusRef.current === 'error' || performance.now() - t0 > 30000) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    setPhase('countdown');
    for (let n = 3; n > 0; n--) {
      setCount(n);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setPhase('recording');
    const frames = await record(RECORD_MS);
    setPhase('checking');
    const reference = await loadReference(lesson.id);
    const attempt: SignRecording = { schema: 1, gloss: lesson.id, kind: 'attempt', source: 'webcam', handedness: 'right', mirrored: false, fps: 30, frames };
    if (!reference) {
      setMessage(`Reference for ${lesson.title} isn't added yet (needs public/references/${lesson.id}.json). Your attempt was captured: ${frames.length} frames.`);
      setPhase('result');
      return;
    }
    const fb = assess(attempt, reference);
    setFeedback(fb);
    recordAttempt(lesson.id, fb.passed);
    setPhase('result');
  };

  // keep latest status readable inside the async check()
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const busy = phase === 'countdown' || phase === 'recording' || phase === 'checking';
  const checkLabel =
    phase === 'countdown' ? `Get ready… ${count}` : phase === 'recording' ? 'Signing…' : phase === 'checking' ? 'Checking…' : phase === 'result' ? 'Try Again' : 'Check My Sign';

  return (
    <>
      {/* BAND 1: Hero Practice & Correction Stage */}
      <section id="practice-stage" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-light-primary uppercase tracking-wider">ISL FAMILY PRACTICE · {lesson.category}</span>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">{lesson.heroTitle}</h1>
            </div>

            <div hidden={mode !== 'child'} className="w-full max-w-prose">
              <div className="torn-strip bg-paper-parchment p-gutter-lg -rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                <p className="font-body text-body-lg text-ink-coffee text-pretty">{lesson.note}</p>
              </div>
            </div>
            <div hidden={mode !== 'parent'} className="w-full max-w-prose">
              <div className="torn-strip bg-paper-parchment p-gutter-lg rotate-1 shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
                <p className="font-body text-body-lg text-ink-coffee text-pretty">
                  Parent tip: Sit face-to-face first so your child sees your hand shape clearly, then try the mirror together.
                </p>
              </div>
            </div>

            {/* Live feedback */}
            <div className="flex flex-col items-start gap-gutter-sm" aria-live="polite">
              {feedback?.passed ? (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                  <span>Sign Matched! {feedback.tip}</span>
                </span>
              ) : (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-warning text-on-warning rounded-none font-label">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">pan_tool</span>
                  <span>{feedback ? feedback.tip : lesson.tip}</span>
                </span>
              )}
              {feedback && (
                <ul className="font-label text-label-sm text-light-on-surface-variant flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                  {feedback.results.map((r) => (
                    <li key={r.param} className={r.ok ? 'text-success' : 'text-light-primary'}>
                      {r.ok ? '✓' : '✗'} {r.param.toUpperCase()}
                    </li>
                  ))}
                </ul>
              )}
              {message && <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">{message}</p>}
              {error && <p className="font-body text-body-md text-light-error max-w-prose">Camera problem: {error}. Allow camera access (the site must be on https or localhost).</p>}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <button type="button" onClick={check} disabled={busy || status === 'starting'} className={BTN_PRIMARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                <span>{status === 'starting' ? 'Opening camera…' : checkLabel}</span>
              </button>
              <button type="button" onClick={() => setShowTip((s) => !s)} aria-expanded={showTip} className={BTN_SECONDARY}>
                <span>{showTip ? 'Hide Hand Tip' : 'Show Hand Tip'}</span>
              </button>
            </div>

            <div hidden={!showTip} className="w-full max-w-prose border-l-2 border-ink-coffee pl-gutter-md py-gutter-xs">
              <p className="font-body text-body-md text-ink-coffee">{lesson.handTip}</p>
            </div>
          </div>

          {/* Collage: live mirror circle + tilted target print */}
          <div className="lg:col-span-7 relative flex items-center justify-center min-h-[460px] py-gutter-lg">
            <svg width="120" height="80" viewBox="0 0 120 80" fill="none" aria-hidden="true" className="hidden md:block absolute top-2 left-6 opacity-80">
              <path d="M10 60C28 24 62 14 104 28" stroke="#251916" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 6" />
              <path d="M96 20L108 29L94 35" stroke="#251916" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            <div className="relative w-[340px] h-[340px] md:w-[410px] md:h-[410px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
              <img src={IMG[0]} alt="Parent and child practicing Indian Sign Language together" hidden={cameraOn} className="w-full h-full object-cover" />
              {/* camera + skeleton, mirrored like a selfie */}
              <video ref={videoRef} hidden={!cameraOn} playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100" />
              <canvas ref={canvasRef} hidden={!cameraOn} className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-paper-parchment/80 pointer-events-none" />

              {phase === 'countdown' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-display-lg text-paper-parchment drop-shadow-[0_2px_6px_rgba(37,25,22,0.6)]">{count}</span>
                </div>
              )}

              <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-gutter-sm">
                <span className={`px-gutter-md py-gutter-xs font-label text-label-sm ${phase === 'recording' ? 'bg-accent text-paper-parchment' : 'bg-ink-coffee text-paper-parchment'}`}>
                  {phase === 'recording' ? '● RECORDING' : status === 'starting' ? 'LOADING…' : 'LIVE MIRROR'}
                </span>
                <button
                  type="button"
                  aria-label={cameraOn ? 'Turn off the mirror' : 'Turn on the mirror'}
                  onClick={() => setPhase(cameraOn ? 'idle' : 'camera')}
                  disabled={busy}
                  className="inline-flex items-center justify-center w-10 h-10 bg-paper-parchment text-ink-coffee border-2 border-ink-coffee rounded-full hover:bg-paper-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">{cameraOn ? 'videocam_off' : 'replay'}</span>
                </button>
              </div>
            </div>

            <div className="absolute -bottom-2 right-2 md:right-6 w-[180px] md:w-[210px] bg-paper-parchment p-gutter-sm pb-gutter-md rotate-3 shadow-[0_10px_24px_rgba(37,25,22,0.18)]">
              <div className="aspect-square overflow-hidden bg-paper-ochre">
                <img src={lesson.img} alt={`Reference Indian Sign Language gesture for ${lesson.title}`} className="w-full h-full object-cover" />
              </div>
              <div className="pt-gutter-sm flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-ink-coffee">TARGET: {lesson.title.toUpperCase()}</span>
                <span className="inline-block w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-ink-coffee text-paper-parchment px-gutter-lg md:px-page-margin py-gutter-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm">TODAY&apos;S FAMILY SIGN · {order}</span>
          <span className="font-label text-label-sm">STEP-BY-STEP POSTURE GUIDE</span>
        </div>
      </div>

      {/* BAND 2: Sign breakdown */}
      <section id="sign-breakdown" className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-display text-display-md-mobile md:text-display-md text-ink-coffee text-balance">{lesson.breakdownTitle}</h2>
              <p className="font-title text-title-lg text-light-on-surface-variant">Two calm checkpoints for parent and child</p>
            </div>
            <div className="flex flex-col gap-gutter-md max-w-prose">
              {[lesson.step1, lesson.step2].map((s, i) => (
                <div key={i} className="flex items-start gap-gutter-md">
                  <span className="font-label text-label-lg text-light-primary shrink-0">0{i + 1}</span>
                  <p className="font-body text-body-md text-ink-coffee">{s}</p>
                </div>
              ))}
            </div>
            <div className="torn-strip bg-paper-ochre p-gutter-md rotate-1 max-w-prose">
              <p className="font-body text-body-md text-ink-coffee">{lesson.parentNote}</p>
            </div>
            <button type="button" onClick={() => pick(next.id)} className={BTN_PRIMARY}>
              <span className="font-label text-label-lg">Next Sign: {next.title}</span>
            </button>
          </div>

          <div className="lg:col-span-6 flex flex-col items-end gap-gutter-lg">
            <div className="w-full max-w-md aspect-[4/3] overflow-hidden blob-cut bg-paper-ochre">
              <img src={lesson.img} alt={`Detailed hand posture for ${lesson.title}`} className="w-full h-full object-cover" />
            </div>
            <div className="flex items-center gap-gutter-md bg-paper-ochre p-gutter-sm -rotate-1 shadow-[0_8px_20px_rgba(37,25,22,0.12)]">
              <div className="w-24 h-24 overflow-hidden shrink-0">
                <img src={next.img} alt={`${next.title} sign thumbnail`} className="w-full h-full object-cover" />
              </div>
              <div className="pr-gutter-sm max-w-[220px]">
                <span className="font-label text-label-sm text-light-primary block">COMPARE SIGN</span>
                <p className="font-body text-body-md text-ink-coffee">
                  {next.title}: {next.short.toLowerCase()}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-paper-ochre text-ink-coffee border-y border-ink-coffee/20 px-gutter-lg md:px-page-margin py-gutter-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm">EVERYDAY FAMILY SIGNS · LESSON 01</span>
          <span className="font-label text-label-sm">SELECT ANY SIGN TO PRACTICE</span>
        </div>
      </div>

      {/* BAND 3: sign picker */}
      <section id="upcoming-signs" className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-baseline justify-between gap-gutter-md">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-ink-coffee">Practice Next</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">Tap a cut-paper sign below to load it into the Practice Mirror.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-stretch gap-gutter-xl">
            {LESSONS.map((l, i) => {
              const round = i % 2 === 0;
              const tilt = ['group-hover:-rotate-2', 'rotate-2 group-hover:rotate-0', 'group-hover:rotate-2', '-rotate-2 group-hover:rotate-0'][i % 4];
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => pick(l.id)}
                  aria-current={l.id === lesson.id}
                  className="group text-left flex flex-col items-start gap-gutter-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary"
                >
                  <div
                    className={`w-40 h-40 overflow-hidden shadow-[0_8px_18px_rgba(37,25,22,0.12)] transition-transform duration-surface-enter ease-surface-enter ${tilt} ${
                      round ? 'rounded-full border-4 border-paper-parchment' : 'bg-paper-parchment p-gutter-xs'
                    }`}
                  >
                    <img src={l.img} alt={`${l.title} ISL sign`} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className={`font-title text-title-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4 ${l.id === lesson.id ? 'underline' : ''}`}>
                      {String(i + 1).padStart(2, '0')} · {l.title}
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">{l.short}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
