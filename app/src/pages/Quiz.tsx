import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, CHIP, Kicker, TornNote } from '../components/ui';
import { FINGERS } from '../assess/handshape';
import { useCatalog, type SignEntry } from '../data/catalog';
import { badges, type Badge } from '../lib/badges';
import { accuracy, isMastered, isWeak, recordAttempt, recordQuiz, useProgress, type SignProgress } from '../lib/progress';
import { useSignCheck, type CheckOutcome } from '../lib/useSignCheck';
import { FRAMING_TIP } from '../lib/framing';
import { resultLabel } from '../assess';

type DeckId = 'letters' | 'numbers' | 'words' | 'mixed' | 'weak';
const DECKS: { id: DeckId; label: string; note: string }[] = [
  { id: 'letters', label: 'Alphabet', note: 'Hold the hand shape for a letter' },
  { id: 'numbers', label: 'Numbers', note: 'Hold the hand shape for a number' },
  { id: 'words', label: 'Words', note: 'Sign a word with movement' },
  { id: 'mixed', label: 'Mixed', note: 'Letters, numbers and words' },
  { id: 'weak', label: 'Weak signs', note: 'Only the signs you miss most' },
];
const LENGTHS = [5, 10, 20];

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Signs in a deck that can actually be checked (they have a reference). */
function deckSigns(deck: DeckId, catalog: SignEntry[], store: Record<string, SignProgress>): SignEntry[] {
  const ok = catalog.filter((s) => s.hasReference);
  if (deck === 'letters') return ok.filter((s) => s.category === 'Alphabet');
  if (deck === 'numbers') return ok.filter((s) => s.category === 'Numbers');
  if (deck === 'words') return ok.filter((s) => s.kind === 'motion');
  if (deck === 'weak') {
    // weakest first; if there are few, top up with the least accurate signs tried so far
    const tried = ok.filter((s) => store[s.id]?.attempts).sort((a, b) => accuracy(store[a.id]) - accuracy(store[b.id]));
    const weak = tried.filter((s) => isWeak(store[s.id]));
    return weak.length >= 5 ? weak : [...weak, ...tried.filter((s) => !weak.includes(s))];
  }
  return ok;
}

/** Pick questions: unmastered signs first, in random order. */
function pickQuestions(deck: DeckId, n: number, catalog: SignEntry[], store: Record<string, SignProgress>) {
  const pool = deckSigns(deck, catalog, store);
  if (deck === 'weak') return pool.slice(0, n);
  const fresh = shuffle(pool.filter((s) => !isMastered(store[s.id])));
  const known = shuffle(pool.filter((s) => isMastered(store[s.id])));
  return [...fresh, ...known].slice(0, n);
}

interface Answer {
  sign: SignEntry;
  passed: boolean;
  hint: boolean;
  points: number;
  tip?: string;
}

/** Points for a right answer: 10, plus 2 for each answer already in the streak (up to +10), halved if the hint was used. */
const pointsFor = (streak: number, hint: boolean) => Math.round((10 + Math.min(10, 2 * streak)) / (hint ? 2 : 1));

export default function Quiz() {
  const catalog = useCatalog();
  const { store, meta } = useProgress();
  const [params] = useSearchParams();
  const [deck, setDeck] = useState<DeckId>((DECKS.find((d) => d.id === params.get('deck'))?.id ?? 'mixed') as DeckId);
  const [length, setLength] = useState(10);
  const [questions, setQuestions] = useState<SignEntry[] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [badgesBefore, setBadgesBefore] = useState<Badge[]>([]);
  const [newBadges, setNewBadges] = useState<Badge[] | null>(null);

  if (!catalog) return <section className="bg-paper-peach px-gutter-lg py-section font-label text-label-lg">Loading signs…</section>;

  const start = (qs: SignEntry[]) => {
    setBadgesBefore(badges({ store, meta, catalog }));
    setAnswers([]);
    setNewBadges(null);
    setQuestions(qs);
  };
  const finish = (all: Answer[]) => {
    const streaks = all.reduce((acc, a) => (a.passed ? { cur: acc.cur + 1, best: Math.max(acc.best, acc.cur + 1) } : { cur: 0, best: acc.best }), { cur: 0, best: 0 });
    recordQuiz({ at: Date.now(), deck, score: all.reduce((n, a) => n + a.points, 0), correct: all.filter((a) => a.passed).length, total: all.length, bestStreak: streaks.best });
    setNewBadges([]); // filled in by Summary once the store has updated
    setQuestions(null);
  };

  if (questions) return <Play key={questions.map((q) => q.id).join()} questions={questions} answers={answers} setAnswers={setAnswers} onFinish={finish} onQuit={() => setQuestions(null)} />;
  if (newBadges) return <Summary answers={answers} deck={deck} before={badgesBefore} catalog={catalog} onAgain={() => start(pickQuestions(deck, length, catalog, store))} onRevise={(signs) => start(signs)} onSetup={() => setNewBadges(null)} />;

  const available = deckSigns(deck, catalog, store);
  const best = meta.quizzes.reduce((m, q) => Math.max(m, q.score), 0);
  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>SIGN QUIZ · {meta.quizzes.length} PLAYED · BEST SCORE {best}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Show Me the Sign</h1>
            </div>
            <TornNote>The quiz shows a word, letter or number. You sign it in the mirror and the app checks it. Right answers in a row build a streak and earn bonus points. Peeking at the hint halves the points.</TornNote>

            <div className="flex flex-col gap-gutter-sm w-full">
              <span className="font-label text-label-sm text-ink-coffee">CHOOSE A DECK</span>
              <div className="flex flex-wrap gap-gutter-sm">
                {DECKS.map((d) => (
                  <button key={d.id} type="button" aria-pressed={deck === d.id} onClick={() => setDeck(d.id)} className={CHIP(deck === d.id)}>
                    {d.label.toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {DECKS.find((d) => d.id === deck)!.note} · {available.length} sign{available.length === 1 ? '' : 's'} ready to check
              </p>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-ink-coffee">QUESTIONS</span>
              <div className="flex flex-wrap gap-gutter-sm">
                {LENGTHS.map((n) => (
                  <button key={n} type="button" aria-pressed={length === n} onClick={() => setLength(n)} className={CHIP(length === n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {available.length ? (
              <button type="button" onClick={() => start(pickQuestions(deck, length, catalog, store))} className={BTN_PRIMARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">play_arrow</span>
                <span>Start Quiz</span>
              </button>
            ) : (
              <p className="font-body text-body-lg text-light-on-surface-variant">
                {deck === 'weak' ? 'No weak signs yet. Practise or play a quiz first, and the signs you miss will show up here.' : 'No signs in this deck can be checked yet.'}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink-coffee">Recent Quizzes</h2>
            {meta.quizzes.length ? (
              <ul className="flex flex-col gap-gutter-sm">
                {[...meta.quizzes].reverse().slice(0, 6).map((q) => (
                  <li key={q.at} className="flex items-center justify-between gap-gutter-md bg-paper-parchment p-gutter-sm shadow-[0_6px_14px_rgba(37,25,22,0.08)]">
                    <span className="font-label text-label-sm text-ink-coffee">
                      {DECKS.find((d) => d.id === q.deck)?.label.toUpperCase() ?? q.deck} · {new Date(q.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {q.correct}/{q.total} right · {q.score} pts
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">Your quiz scores will appear here.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Play({
  questions,
  answers,
  setAnswers,
  onFinish,
  onQuit,
}: {
  questions: SignEntry[];
  answers: Answer[];
  setAnswers: (a: Answer[]) => void;
  onFinish: (a: Answer[]) => void;
  onQuit: () => void;
}) {
  const i = answers.length;
  const sign = questions[Math.min(i, questions.length - 1)];
  const [hint, setHint] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const cam = useSignCheck(true);
  const streak = useMemo(() => {
    let n = 0;
    for (let k = answers.length - 1; k >= 0 && answers[k].passed; k--) n++;
    return n;
  }, [answers]);
  const score = answers.reduce((n, a) => n + a.points, 0);
  const isStatic = sign.kind === 'static';
  const busy = cam.phase === 'framing' || cam.phase === 'countdown' || cam.phase === 'recording' || cam.phase === 'checking';

  const go = async () => {
    setOutcome(null);
    const o = await cam.check(sign);
    if (!o.unchecked) recordAttempt(sign.id, o.passed);
    setOutcome(o);
  };
  const next = (o: CheckOutcome | null) => {
    const passed = !!o?.passed;
    const a: Answer = { sign, passed, hint, points: passed ? pointsFor(streak, hint) : 0, tip: o?.feedback?.tip ?? o?.shape?.tip };
    const all = [...answers, a];
    setHint(false);
    setOutcome(null);
    cam.reset();
    setAnswers(all);
    if (all.length >= questions.length) onFinish(all);
  };

  const what = sign.category === 'Alphabet' ? 'the letter' : sign.category === 'Numbers' ? 'the number' : 'the word';
  const label =
    cam.phase === 'holding' ? 'Give Up' : cam.phase === 'framing' ? 'Waiting for you to be in frame…' : cam.phase === 'countdown' ? `Get ready… ${cam.count}` : cam.phase === 'recording' ? `Sign now (${cam.recSeconds} s)…` : cam.phase === 'checking' ? 'Checking…' : 'Check Me';

  return (
    <>
      <Bar
        left={`QUESTION ${i + 1} OF ${questions.length}`}
        right={
          <span className="inline-flex items-center gap-gutter-md">
            <span>SCORE {score}</span>
            <span className="inline-flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">local_fire_department</span>STREAK {streak}
            </span>
          </span>
        }
      />
      <div className="h-1.5 bg-paper-ochre" aria-hidden="true">
        <div className="h-full bg-accent transition-all duration-surface-enter" style={{ width: `${(100 * i) / questions.length}%` }} />
      </div>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>SIGN {what.toUpperCase()}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">{sign.en}</h1>
              <span className="font-label text-label-sm text-light-on-surface-variant">{sign.category.toUpperCase()}</span>
            </div>

            <div aria-live="polite" className="flex flex-col items-start gap-gutter-sm">
              {outcome ? (
                outcome.unchecked ? (
                  <p className="font-body text-body-md text-ink-coffee max-w-prose">{outcome.reason ?? 'This sign could not be checked.'} Press Try Once More, or skip it.</p>
                ) : (
                  <>
                    <span role="status" className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label ${outcome.passed ? 'bg-success text-on-success' : 'bg-warning text-on-warning'}`}>
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">{outcome.passed ? 'check_circle' : 'pan_tool'}</span>
                      <span>{outcome.passed ? `Correct! +${pointsFor(streak, hint)} points` : 'Not quite.'}</span>
                    </span>
                    {!outcome.passed && (outcome.feedback?.tip || outcome.shape?.tip) && (
                      <p className="font-body text-body-md text-ink-coffee max-w-prose">Tip: {outcome.feedback?.tip ?? outcome.shape?.tip}</p>
                    )}
                    {outcome.feedback && (
                      <ul className="font-label text-label-sm flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                        {outcome.feedback.results.map((r) => (
                          <li key={`${r.hand}-${r.param}`} className={r.ok ? 'text-success' : 'text-light-primary'}>
                            {r.ok ? '✓' : '✗'} {resultLabel(r)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )
              ) : cam.phase === 'framing' ? (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label bg-warning text-on-warning">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">accessibility_new</span>
                  <span>{cam.framing && cam.framing !== 'ok' ? FRAMING_TIP[cam.framing] : 'Hold still, checking you are in frame…'}</span>
                </span>
              ) : cam.phase === 'holding' ? (
                <>
                  <span role="status" className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label ${cam.shape?.ok ? 'bg-success text-on-success' : 'bg-warning text-on-warning'}`}>
                    <span>{cam.shape?.ok ? 'That’s it, hold still…' : cam.shape ? cam.shape.tip : 'Show your hand in the mirror.'}</span>
                  </span>
                  {cam.shape && cam.shape.fingers.length > 0 && (
                    <ul className="font-label text-label-sm flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                      {FINGERS.map((f, k) => (
                        <li key={f} className={cam.shape!.fingers[k] ? 'text-success' : 'text-light-primary'}>
                          {cam.shape!.fingers[k] ? '✓' : '✗'} {f.toUpperCase()}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
                  {isStatic
                    ? 'Press Check Me, then make the hand shape and hold it still.'
                    : 'Sit back so your head, both shoulders and your hands are in the mirror. Press Check Me, and after the 3-2-1 countdown sign the word once.'}
                </p>
              )}
              {cam.error && <p className="font-body text-body-md text-light-error max-w-prose">Camera problem: {cam.error}. Allow camera access (the site must be on https or localhost).</p>}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              {outcome ? (
                <>
                  <button type="button" onClick={() => next(outcome)} className={BTN_PRIMARY}>
                    <span>{i + 1 >= questions.length ? 'See Results' : 'Next Question'}</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
                  </button>
                  {!outcome.passed && (
                    <button type="button" onClick={go} className={BTN_SECONDARY}>
                      Try Once More
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button type="button" onClick={cam.phase === 'holding' ? cam.stop : go} disabled={busy || cam.status === 'starting'} className={BTN_PRIMARY}>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                    <span>{cam.status === 'starting' ? 'Opening camera…' : label}</span>
                  </button>
                  <button type="button" onClick={() => setHint(true)} disabled={hint} className={BTN_SECONDARY}>
                    {hint ? 'Hint shown (half points)' : 'Show Hint'}
                  </button>
                  <button type="button" onClick={() => next(null)} disabled={busy || cam.phase === 'holding'} className="font-label text-label-lg text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
                    Skip
                  </button>
                </>
              )}
            </div>
            <button type="button" onClick={onQuit} className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
              Quit quiz
            </button>
          </div>

          <div className="lg:col-span-7 relative flex items-center justify-center min-h-[460px] py-gutter-lg">
            <div className="relative w-[340px] h-[340px] md:w-[410px] md:h-[410px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
              <video ref={cam.videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100" />
              <canvas ref={cam.canvasRef} className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-paper-parchment/80 pointer-events-none" />
              {cam.phase === 'countdown' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-display-lg text-paper-parchment drop-shadow-[0_2px_6px_rgba(37,25,22,0.6)]">{cam.count}</span>
                </div>
              )}
              {isStatic && (cam.phase === 'holding' || cam.phase === 'done') && (
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" aria-hidden="true">
                  <circle cx="50" cy="50" r="48" fill="none" stroke={cam.shape?.ok ? '#3F7D4E' : '#C84B31'} strokeWidth="3" strokeDasharray={`${cam.held * 301.6} 301.6`} strokeLinecap="round" />
                </svg>
              )}
              <div className="absolute bottom-5 inset-x-0 flex justify-center">
                <span className={`px-gutter-md py-gutter-xs font-label text-label-sm ${cam.phase === 'recording' ? 'bg-accent text-paper-parchment' : 'bg-ink-coffee text-paper-parchment'}`}>
                  {cam.phase === 'recording' ? '● RECORDING' : !isStatic && cam.status === 'live' && cam.framing && cam.framing !== 'ok' ? 'SIT BACK' : cam.phase === 'holding' ? `HOLD ${Math.round(cam.held * 100)}%` : cam.status === 'starting' ? 'LOADING…' : 'LIVE MIRROR'}
                </span>
              </div>
            </div>

            {hint && (
              <div className="absolute -bottom-2 right-2 md:right-6 w-[180px] md:w-[210px] bg-paper-parchment p-gutter-sm pb-gutter-md rotate-3 shadow-[0_10px_24px_rgba(37,25,22,0.18)]">
                <div className="aspect-square overflow-hidden bg-paper-ochre">
                  <SignVisual sign={sign} preferGuide />
                </div>
                <div className="pt-gutter-sm">
                  <span className="font-label text-label-sm text-ink-coffee">HINT: {sign.en.toUpperCase()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Summary({
  answers,
  deck,
  before,
  catalog,
  onAgain,
  onRevise,
  onSetup,
}: {
  answers: Answer[];
  deck: DeckId;
  before: Badge[];
  catalog: SignEntry[];
  onAgain: () => void;
  onRevise: (signs: SignEntry[]) => void;
  onSetup: () => void;
}) {
  const { store, meta } = useProgress();
  const now = badges({ store, meta, catalog });
  const earned = now.filter((b) => b.earned && !before.find((x) => x.id === b.id)?.earned);
  const correct = answers.filter((a) => a.passed).length;
  const score = answers.reduce((n, a) => n + a.points, 0);
  const missed = answers.filter((a) => !a.passed).map((a) => a.sign);
  const pct = answers.length ? Math.round((100 * correct) / answers.length) : 0;
  const deckLabel = DECKS.find((d) => d.id === deck)?.label ?? deck;

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <Kicker>QUIZ RESULTS · {deckLabel.toUpperCase()}</Kicker>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">{pct >= 80 ? 'Brilliant Signing!' : pct >= 50 ? 'Nicely Done!' : 'Good Practice!'}</h1>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[
              { n: score, label: 'POINTS' },
              { n: `${correct}/${answers.length}`, label: 'CORRECT' },
              { n: `${pct}%`, label: 'ACCURACY' },
              { n: meta.quizzes.at(-1)?.bestStreak ?? 0, label: 'BEST STREAK' },
            ].map((s, k) => (
              <div key={s.label} className={`p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${k % 2 ? 'bg-paper-ochre rotate-1' : 'bg-paper-parchment -rotate-1'}`}>
                <div className="font-display text-display-md text-ink-coffee">{s.n}</div>
                <div className="font-label text-label-sm text-light-primary">{s.label}</div>
              </div>
            ))}
          </div>
          {earned.length > 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-ink-coffee">NEW BADGES</span>
              <div className="flex flex-wrap gap-gutter-md">
                {earned.map((b) => (
                  <span key={b.id} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-success text-on-success font-label text-label-lg">
                    <span className="material-symbols-outlined" aria-hidden="true">{b.icon}</span>
                    {b.title}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-gutter-md">
            <button type="button" onClick={onAgain} className={BTN_PRIMARY}>
              Play Again
            </button>
            {missed.length > 0 && (
              <button type="button" onClick={() => onRevise(missed)} className={BTN_SECONDARY}>
                Retry the {missed.length} I Missed
              </button>
            )}
            <button type="button" onClick={onSetup} className={BTN_SECONDARY}>
              Change Deck
            </button>
            <Link to="/progress" className={BTN_SECONDARY}>
              See My Progress
            </Link>
          </div>
        </div>
      </section>

      <Bar left="YOUR ANSWERS" right="TAP A SIGN TO PRACTISE IT" />
      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <ul className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {answers.map((a, k) => (
            <li key={k}>
              <Link to={`/practice?sign=${a.sign.id}`} className="flex items-center gap-gutter-md bg-paper-peach p-gutter-sm hover:bg-paper-ochre transition-colors">
                <span className={`material-symbols-outlined ${a.passed ? 'text-success' : 'text-light-primary'}`} aria-label={a.passed ? 'correct' : 'missed'}>
                  {a.passed ? 'check_circle' : 'cancel'}
                </span>
                <span className="font-title text-title-md text-ink-coffee flex-1">{a.sign.en}</span>
                <span className="font-label text-label-sm text-light-on-surface-variant">{a.passed ? `+${a.points}${a.hint ? ' (hint)' : ''}` : (a.tip ?? 'skipped')}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
