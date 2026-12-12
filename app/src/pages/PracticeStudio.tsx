import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMode } from '../components/mode';
import { IMG } from '../data/images';
import { loadReference, loadStaticReference, slug, useCatalog, type SignEntry, type StaticReference } from '../data/catalog';
import HandShapeVisual from '../components/HandShapeVisual';
import { assessHandshape, FINGERS, type ShapeResult } from '../assess/handshape';
import SignVisual from '../components/SignVisual';
import ReferencePlayer from '../components/ReferencePlayer';
import { assess, resultLabel, type Feedback } from '../assess';
import { framingOf, FRAMING_TIP, type Framing } from '../lib/framing';
import { recordAttempt } from '../lib/progress';
import type { Frame, Point3, SignRecording } from '../lib/types';
import { useLandmarkStream } from '../lib/useLandmarkStream';
import { normalizeRecording, trimIdle } from '../lib/normalize';

type Phase = 'idle' | 'camera' | 'framing' | 'countdown' | 'recording' | 'checking' | 'holding' | 'result';
const RECORD_MS = 3000;
/** Still signs: matching frames in a row needed to pass (~0.5 s), and how long to keep trying. */
const HOLD_FRAMES = 15;
const HOLD_TIMEOUT_MS = 20000;
/** Moving signs: frames in a row with shoulders and a hand in view before recording, and how long to wait. */
const FRAMED_FRAMES = 10;
const FRAMING_TIMEOUT_MS = 20000;

const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-none font-label hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-coffee transition-colors duration-state-change ease-state-change disabled:opacity-60';
const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-gutter-sm bg-paper-parchment text-ink-coffee border-2 border-ink-coffee px-gutter-lg py-gutter-md rounded-none font-label hover:bg-paper-ochre focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change';

/** Coaching text: hand-written lesson if there is one, otherwise generic guidance for any sign. */
function contentFor(sign: SignEntry) {
  if (sign.kind === 'static') {
    const what = sign.category === 'Numbers' ? `number ${sign.en}` : `letter ${sign.en}`;
    return {
      title: sign.en,
      category: sign.category.toUpperCase(),
      heroTitle: `${sign.category === 'Numbers' ? 'Number' : 'Letter'} ${sign.en}`,
      note: `Copy the hand shape for ${what}, then hold it still in the mirror. The check looks at each finger and tells you which one to bend or straighten.`,
      tip: 'Gentle Tip: Hold your hand up near your chest, fingers facing the camera',
      handTip: 'Look at which fingers are bent and which are straight in the picture. The red dots are the fingertips.',
      breakdownTitle: `How to Sign ${what}`,
      step1: 'Make the shape slowly, one finger at a time, copying the picture.',
      step2: 'Hold it still for a moment. When every finger matches, the mirror turns green.',
      parentNote: `Parent note: Fingerspell family names together, one letter a day is plenty.`,
      short: sign.category === 'Numbers' ? 'Number' : 'Letter',
    };
  }
  const l = sign.lesson;
  return {
    title: sign.en,
    category: sign.category.toUpperCase(),
    heroTitle: l?.heroTitle ?? sign.en,
    note: l?.note ?? `Watch the moving guide, then sign ${sign.en} in the mirror. The check looks at where your hand is, which way your palm faces and how it moves.`,
    tip: l?.tip ?? 'Gentle Tip: Keep your face, chest and both hands inside the mirror',
    handTip: l?.handTip ?? 'Check two things: (1) Your hand starts where the guide starts, (2) It finishes where the guide finishes.',
    breakdownTitle: l?.breakdownTitle ?? `How to Sign ${sign.en}`,
    step1: l?.step1 ?? 'Watch the guide twice: first notice where the hand starts, then where it ends.',
    step2: l?.step2 ?? 'Sign slowly in the mirror. The check gives you one thing to fix at a time.',
    parentNote: l?.parentNote ?? `Parent note: Use ${sign.en} in a real moment today so your child sees it in context.`,
    short: l?.short ?? sign.category,
  };
}

/** Practice Studio: the team's design, with the circular "live mirror" wired to the camera + assessors. */
export default function PracticeStudio() {
  const [params] = useSearchParams();
  const catalog = useCatalog();
  if (!catalog) return <section className="bg-paper-peach px-gutter-lg py-section font-label text-label-lg">Loading signs…</section>;
  const want = slug(params.get('sign') ?? '');
  const sign = catalog.find((s) => s.id === want || slug(s.en) === want || s.lesson?.id === want) ?? catalog.find((s) => s.lesson) ?? catalog[0];
  // keyed by sign so switching signs resets the camera and feedback
  return <Studio key={sign.id} sign={sign} catalog={catalog} />;
}

function Studio({ sign, catalog }: { sign: SignEntry; catalog: SignEntry[] }) {
  const lesson = contentFor(sign);
  const { mode } = useMode();
  const navigate = useNavigate();
  const group = catalog.filter((s) => s.category === sign.category);
  const idx = group.indexOf(sign);
  const next = group[(idx + 1) % group.length];
  const order = `${String(idx + 1).padStart(2, '0')} OF ${String(group.length).padStart(2, '0')}`;
  // the next few signs in this category, for the picker
  const upcoming = Array.from({ length: Math.min(8, group.length) }, (_, i) => group[(idx + i) % group.length]);

  const [phase, setPhase] = useState<Phase>('idle');
  const [count, setCount] = useState(3);
  const [recSeconds, setRecSeconds] = useState(3);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showTip, setShowTip] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState<ShapeResult | null>(null);
  const [held, setHeld] = useState(0);
  const [framing, setFraming] = useState<Framing | null>(null);
  const framed = useRef<{ state: Framing; streak: number }>({ state: 'no-body', streak: 0 });
  const cameraOn = phase !== 'idle';
  const isStatic = sign.kind === 'static';

  // live hand-shape check for still signs, run on every camera frame while holding
  const hold = useRef<{ ref: StaticReference; streak: number; n: number; code: string; timer: number } | null>(null);
  const finishHold = useCallback(
    (passed: boolean) => {
      const h = hold.current;
      if (!h) return;
      clearTimeout(h.timer);
      hold.current = null;
      recordAttempt(sign.id, passed);
      setPhase('result');
    },
    [sign.id],
  );
  const onFrame = useCallback(
    (f: Frame, aspect: number) => {
      const fr = framingOf(f);
      const prev = framed.current;
      framed.current = { state: fr, streak: fr === 'ok' ? prev.streak + 1 : 0 };
      if (fr !== prev.state) setFraming(fr);
      const h = hold.current;
      if (!h) return;
      const hands = [f.rh, f.lh].filter((x): x is Point3[] => !!x).map((hd) => hd.map(([x, y, z]) => [x * aspect, y, z] as Point3));
      const r = assessHandshape(hands, h.ref.samples);
      h.streak = r.ok ? h.streak + 1 : 0;
      h.n++;
      // re-render a few times a second, or straight away when the advice changes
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
  const { status, error, record } = useLandmarkStream(videoRef, canvasRef, cameraOn, onFrame);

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
    if (isStatic) {
      setShape(null);
      setHeld(0);
      const ref = await loadStaticReference(sign.id);
      if (!ref || !ref.samples.length) {
        setMessage(`The hand-shape picture for ${sign.en} isn't added yet (needs public/references/static/${sign.id}.json).`);
        setPhase('result');
        return;
      }
      hold.current = { ref, streak: 0, n: 0, code: '', timer: window.setTimeout(() => finishHold(false), HOLD_TIMEOUT_MS) };
      setPhase('holding');
      return;
    }
    // record about as long as the reference sign takes, plus a little slack
    const reference = await loadReference(sign.id);
    let recordMs = RECORD_MS;
    if (reference) {
      const active = trimIdle(normalizeRecording(reference));
      if (active.length > 1) recordMs = Math.min(9000, Math.max(RECORD_MS, active[active.length - 1].t - active[0].t + 1500));
    }
    setRecSeconds(Math.round(recordMs / 1000));
    // the check compares hand position with the body, so wait until both shoulders and a hand are in view
    if (framed.current.streak < FRAMED_FRAMES) {
      setPhase('framing');
      const f0 = performance.now();
      while (framed.current.streak < FRAMED_FRAMES) {
        if (performance.now() - f0 > FRAMING_TIMEOUT_MS) {
          setMessage(`Not checked: ${FRAMING_TIP[framed.current.state]}`);
          setPhase('result');
          return;
        }
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    setPhase('countdown');
    for (let n = 3; n > 0; n--) {
      setCount(n);
      await new Promise((r) => setTimeout(r, 1000));
    }
    setPhase('recording');
    const frames = await record(recordMs);
    setPhase('checking');
    const attempt: SignRecording = { schema: 1, gloss: sign.id, kind: 'attempt', source: 'webcam', handedness: 'right', mirrored: false, fps: 30, frames };
    if (!reference) {
      setMessage(`Reference for ${sign.en} isn't added yet (needs public/references/${sign.id}.json). Your attempt was captured: ${frames.length} frames.`);
      setPhase('result');
      return;
    }
    const fb = assess(attempt, reference);
    setFeedback(fb);
    recordAttempt(sign.id, fb.passed);
    setPhase('result');
  };

  // keep latest status readable inside the async check()
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const busy = phase === 'framing' || phase === 'countdown' || phase === 'recording' || phase === 'checking';
  const checkLabel =
    phase === 'holding'
      ? 'Stop'
      : phase === 'framing' ? 'Waiting for you to be in frame…' : phase === 'countdown' ? `Get ready… ${count}` : phase === 'recording' ? `Sign now (${recSeconds} s)…` : phase === 'checking' ? 'Checking…' : phase === 'result' ? 'Try Again' : 'Check My Sign';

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
              {isStatic ? (
                <>
                  <span
                    role="status"
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-none font-label ${shape?.ok ? 'bg-success text-on-success' : 'bg-warning text-on-warning'}`}
                  >
                    <span className="material-symbols-outlined text-label-lg" aria-hidden="true">{shape?.ok ? 'check_circle' : 'pan_tool'}</span>
                    <span>
                      {phase === 'result' && shape?.ok && held >= 1
                        ? `${lesson.heroTitle} matched! Well done.`
                        : phase === 'holding' && shape?.ok
                          ? 'That’s it, hold still…'
                          : shape
                            ? shape.tip
                            : phase === 'holding'
                              ? 'Show your hand in the mirror.'
                              : lesson.tip}
                    </span>
                  </span>
                  {shape && shape.fingers.length > 0 && (
                    <ul className="font-label text-label-sm flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                      {FINGERS.map((f, i) => (
                        <li key={f} className={shape.fingers[i] ? 'text-success' : 'text-light-primary'}>
                          {shape.fingers[i] ? '✓' : '✗'} {f.toUpperCase()}
                        </li>
                      ))}
                    </ul>
                  )}
                  {phase === 'result' && !(shape?.ok && held >= 1) && !message && (
                    <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">Not quite yet. Compare your fingers with the picture and try again.</p>
                  )}
                </>
              ) : feedback?.passed ? (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success rounded-none font-label">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                  <span>Sign Matched! {feedback.tip}</span>
                </span>
              ) : (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-warning text-on-warning rounded-none font-label">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">pan_tool</span>
                  <span>{phase === 'framing' ? (framing && framing !== 'ok' ? FRAMING_TIP[framing] : 'Hold still, checking you are in frame…') : feedback ? feedback.tip : lesson.tip}</span>
                </span>
              )}
              {feedback && (
                <ul className="font-label text-label-sm text-light-on-surface-variant flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                  {feedback.results.map((r) => (
                    <li key={`${r.hand}-${r.param}`} className={r.ok ? 'text-success' : 'text-light-primary'}>
                      {r.ok ? '✓' : '✗'} {resultLabel(r)}
                    </li>
                  ))}
                </ul>
              )}
              {message && <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">{message}</p>}
              {error && <p className="font-body text-body-md text-light-error max-w-prose">Camera problem: {error}. Allow camera access (the site must be on https or localhost).</p>}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <button type="button" onClick={phase === 'holding' ? () => finishHold(false) : check} disabled={busy || status === 'starting'} className={BTN_PRIMARY}>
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
              {!cameraOn &&
                (isStatic ? (
                  <HandShapeVisual sign={sign} className="p-10" />
                ) : sign.hasReference ? (
                  <ReferencePlayer id={sign.id} className="w-full h-full p-8" />
                ) : (
                  <img src={IMG[0]} alt="Parent and child practicing Indian Sign Language together" className="w-full h-full object-cover" />
                ))}
              {/* camera + skeleton, mirrored like a selfie */}
              <video ref={videoRef} hidden={!cameraOn} playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100" />
              <canvas ref={canvasRef} hidden={!cameraOn} className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-paper-parchment/80 pointer-events-none" />

              {phase === 'countdown' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-display-lg text-paper-parchment drop-shadow-[0_2px_6px_rgba(37,25,22,0.6)]">{count}</span>
                </div>
              )}

              {(phase === 'holding' || (phase === 'result' && isStatic)) && (
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" aria-hidden="true">
                  <circle cx="50" cy="50" r="48" fill="none" stroke={shape?.ok ? '#3F7D4E' : '#C84B31'} strokeWidth="3" strokeDasharray={`${held * 301.6} 301.6`} strokeLinecap="round" />
                </svg>
              )}
              <div className="absolute bottom-5 inset-x-0 flex items-center justify-center gap-gutter-sm">
                <span className={`px-gutter-md py-gutter-xs font-label text-label-sm ${phase === 'recording' ? 'bg-accent text-paper-parchment' : 'bg-ink-coffee text-paper-parchment'}`}>
                  {phase === 'recording'
                    ? '● RECORDING'
                    : !isStatic && status === 'live' && framing && framing !== 'ok'
                      ? 'SIT BACK'
                    : phase === 'holding'
                      ? `HOLD ${Math.round(held * 100)}%`
                      : status === 'starting'
                        ? 'LOADING…'
                        : cameraOn
                          ? 'LIVE MIRROR'
                          : isStatic
                            ? 'HAND SHAPE'
                            : sign.hasReference
                              ? 'MOVING GUIDE'
                              : 'LIVE MIRROR'}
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
                <SignVisual sign={sign} preferGuide />
              </div>
              <div className="pt-gutter-sm flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-ink-coffee">TARGET: {sign.en.toUpperCase()}</span>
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
              <span className="font-label text-label-lg">Next Sign: {next.en}</span>
            </button>
          </div>

          <div className="lg:col-span-6 flex flex-col items-end gap-gutter-lg">
            <div className="w-full max-w-md aspect-[4/3] overflow-hidden blob-cut bg-paper-ochre">
              {sign.lesson || isStatic ? <SignVisual sign={sign} /> : <ReferencePlayer id={sign.id} className="w-full h-full" />}
            </div>
            <div className="flex items-center gap-gutter-md bg-paper-ochre p-gutter-sm -rotate-1 shadow-[0_8px_20px_rgba(37,25,22,0.12)]">
              <div className="w-24 h-24 overflow-hidden shrink-0">
                <SignVisual sign={next} still />
              </div>
              <div className="pr-gutter-sm max-w-[220px]">
                <span className="font-label text-label-sm text-light-primary block">COMPARE SIGN</span>
                <p className="font-body text-body-md text-ink-coffee">
                  Next up: {next.en}{next.lesson ? ` (${next.lesson.short.toLowerCase()})` : ''}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-paper-ochre text-ink-coffee border-y border-ink-coffee/20 px-gutter-lg md:px-page-margin py-gutter-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm">{sign.category.toUpperCase()} · {group.length} SIGNS</span>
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
          <div className="grid grid-cols-2 lg:grid-cols-4 items-stretch gap-gutter-xl">
            {upcoming.map((l, i) => {
              const round = i % 2 === 0;
              const tilt = ['group-hover:-rotate-2', 'rotate-2 group-hover:rotate-0', 'group-hover:rotate-2', '-rotate-2 group-hover:rotate-0'][i % 4];
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => pick(l.id)}
                  aria-current={l.id === sign.id}
                  className="group text-left flex flex-col items-start gap-gutter-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary"
                >
                  <div
                    className={`w-40 h-40 overflow-hidden shadow-[0_8px_18px_rgba(37,25,22,0.12)] transition-transform duration-surface-enter ease-surface-enter ${tilt} ${
                      round ? 'rounded-full border-4 border-paper-parchment' : 'bg-paper-parchment p-gutter-xs'
                    }`}
                  >
                    <SignVisual sign={l} still />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className={`font-title text-title-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4 ${l.id === sign.id ? 'underline' : ''}`}>
                      {String(((idx + i) % group.length) + 1).padStart(2, '0')} · {l.en}
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">{l.lesson?.short ?? (l.kind === 'static' ? (l.hasReference ? 'Hand shape check' : 'Picture coming soon') : l.hasReference ? 'Moving guide available' : 'Guide coming soon')}</span>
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
