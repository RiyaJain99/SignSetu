import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HandShapeVisual from '../components/HandShapeVisual';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, CHIP, Kicker, TornNote } from '../components/ui';
import { FINGERS } from '../assess/handshape';
import { useCatalog, type SignEntry } from '../data/catalog';
import { isWeak, recordAttempt, recordSpell, useProgress } from '../lib/progress';
import { useSignCheck, type CheckOutcome } from '../lib/useSignCheck';

const SUGGESTIONS = ['HI', 'MAA', 'PAPA', 'CAT', 'BALL', 'BOOK', 'MILK', 'INDIA', 'WATER', 'SCHOOL'];
const MAX_LETTERS = 20;
/** how long to try for one letter before it counts as a miss */
const LETTER_TIMEOUT_MS = 12000;
/** pause on a matched letter before moving on */
const NEXT_DELAY_MS = 700;

/** Keep only letters A–Z and single spaces (spaces split a name into words and are not signed). */
const cleanWord = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z ]/g, '')
    .replace(/ +/g, ' ')
    .trimStart()
    .slice(0, MAX_LETTERS + 5);
const lettersIn = (w: string) => w.replace(/ /g, '').length;

type Mark = 'todo' | 'clean' | 'retry' | 'skipped';

/** Fingerspelling: type a word or a name and spell it letter by letter, each letter checked by the still hand-shape hold. */
export default function Fingerspell() {
  const catalog = useCatalog();
  const { store, meta } = useProgress();
  const [text, setText] = useState('');
  const [guide, setGuide] = useState(true);
  const [word, setWord] = useState<string | null>(null);
  const [result, setResult] = useState<{ word: string; marks: Mark[]; ms: number } | null>(null);
  const [run, setRun] = useState(0);

  if (!catalog) return <section className="bg-paper-peach px-gutter-lg py-section font-label text-label-lg">Loading letters…</section>;
  const letters = catalog.filter((s) => s.category === 'Alphabet');
  const weakLetters = letters.filter((s) => isWeak(store[s.id])).map((s) => s.en);
  const recent = [...new Set([...(meta.spells ?? [])].reverse().map((r) => r.word))].slice(0, 6);
  const spells = meta.spells ?? [];

  const start = (w: string) => {
    const c = cleanWord(w).trim();
    if (!lettersIn(c)) return;
    setResult(null);
    setRun((n) => n + 1);
    setWord(c);
  };

  if (word)
    return (
      <Play
        key={run}
        word={word}
        letters={letters}
        guide={guide}
        setGuide={setGuide}
        onDone={(marks, ms) => {
          recordSpell({
            at: Date.now(),
            word,
            clean: marks.filter((m) => m === 'clean').length,
            matched: marks.filter((m) => m === 'clean' || m === 'retry').length,
            skipped: marks.filter((m) => m === 'skipped').length,
            ms,
          });
          setResult({ word, marks, ms });
          setWord(null);
        }}
        onQuit={() => setWord(null)}
      />
    );
  if (result) return <Summary {...result} letters={letters} onAgain={() => start(result.word)} onNew={() => setResult(null)} />;

  const c = cleanWord(text).trim();
  return (
    <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
          <div className="flex flex-col gap-gutter-sm">
            <Kicker>FINGERSPELLING · {spells.length} WORD{spells.length === 1 ? '' : 'S'} SPELLED</Kicker>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Spell It With Your Hands</h1>
          </div>
          <TornNote>Type a word or your name. Then sign it one letter at a time in the mirror. Hold each hand shape still until the ring fills, and the next letter comes up by itself.</TornNote>

          <form
            className="flex flex-col gap-gutter-sm w-full max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              start(text);
            }}
          >
            <label htmlFor="spell-word" className="font-label text-label-sm text-ink-coffee">
              WORD OR NAME
            </label>
            <div className="flex flex-wrap gap-gutter-sm">
              <input
                id="spell-word"
                value={text}
                onChange={(e) => setText(cleanWord(e.target.value))}
                placeholder="Type your name"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-[220px] bg-paper-parchment border-2 border-ink-coffee px-gutter-md py-gutter-md font-headline text-headline-md tracking-[0.2em] text-ink-coffee placeholder:text-light-on-surface-variant placeholder:tracking-normal placeholder:font-body placeholder:text-body-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              />
              <button type="submit" disabled={!lettersIn(c) || lettersIn(c) > MAX_LETTERS} className={BTN_PRIMARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">sign_language</span>
                <span>Start Spelling</span>
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {lettersIn(c) > MAX_LETTERS ? `That is ${lettersIn(c)} letters. Try ${MAX_LETTERS} or fewer.` : 'Letters A to Z only. Spaces are fine for a full name.'}
            </p>
          </form>

          <div className="flex flex-col gap-gutter-sm w-full">
            <span className="font-label text-label-sm text-ink-coffee">OR PICK A WORD</span>
            <div className="flex flex-wrap gap-gutter-sm">
              {SUGGESTIONS.map((w) => (
                <button key={w} type="button" onClick={() => start(w)} className={CHIP(false)}>
                  {w}
                </button>
              ))}
            </div>
          </div>

          {weakLetters.length > 0 && (
            <div className="flex flex-col gap-gutter-sm w-full">
              <span className="font-label text-label-sm text-ink-coffee">LETTERS TO REVISE</span>
              <button type="button" onClick={() => start(weakLetters.slice(0, 8).join(''))} className={BTN_SECONDARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
                Spell my weak letters: {weakLetters.slice(0, 8).join(' ')}
              </button>
            </div>
          )}

          <button type="button" aria-pressed={guide} onClick={() => setGuide(!guide)} className={CHIP(guide)}>
            {guide ? '✓ ' : ''}SHOW EACH HAND SHAPE AS I GO
          </button>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-ink-coffee">Recent Words</h2>
          {spells.length ? (
            <>
              <div className="flex flex-wrap gap-gutter-sm">
                {recent.map((w) => (
                  <button key={w} type="button" onClick={() => start(w)} className={CHIP(false)}>
                    {w}
                  </button>
                ))}
              </div>
              <ul className="flex flex-col gap-gutter-sm">
                {[...spells].reverse().slice(0, 6).map((r) => (
                  <li key={r.at} className="flex items-center justify-between gap-gutter-md bg-paper-parchment p-gutter-sm shadow-[0_6px_14px_rgba(37,25,22,0.08)]">
                    <span className="font-label text-label-sm text-ink-coffee">
                      {r.word} · {new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {r.matched}/{lettersIn(r.word)} letters · {Math.round(r.ms / 1000)} s
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">The words you spell will appear here.</p>
          )}
        </div>
      </div>
    </section>
  );
}

/** The word as letter tiles: matched letters green, retried ones gold, skipped ones crossed, the current one raised. */
function Tiles({ word, marks, active }: { word: string; marks: Mark[]; active?: number }) {
  // index of each character among the letters (spaces get -1)
  const idx = word.split('').reduce<number[]>((acc, ch) => [...acc, ch === ' ' ? -1 : acc.filter((x) => x >= 0).length], []);
  return (
    <ol className="flex flex-wrap items-end gap-gutter-xs" aria-label={`Spelling ${word}`}>
      {word.split('').map((ch, i) => {
        if (ch === ' ') return <li key={i} className="w-4" aria-hidden="true" />;
        const j = idx[i];
        const m = marks[j];
        const on = j === active;
        const tone =
          m === 'clean' ? 'bg-success text-on-success border-success' : m === 'retry' ? 'bg-warning text-on-warning border-warning' : m === 'skipped' ? 'bg-paper-ochre text-light-on-surface-variant border-ink-coffee/30 line-through' : on ? 'bg-paper-parchment text-ink-coffee border-accent' : 'bg-paper-parchment text-ink-coffee/50 border-ink-coffee/20';
        return (
          <li
            key={i}
            aria-current={on ? 'step' : undefined}
            aria-label={`${ch}${m === 'todo' ? (on ? ', now' : '') : `, ${m === 'skipped' ? 'skipped' : 'matched'}`}`}
            className={`w-11 h-14 md:w-14 md:h-[72px] flex items-center justify-center border-2 font-display text-headline-md md:text-display-md transition-all duration-state-change ${tone} ${on ? '-translate-y-2 shadow-[0_8px_18px_rgba(37,25,22,0.18)]' : ''}`}
          >
            {ch}
          </li>
        );
      })}
    </ol>
  );
}

function Play({
  word,
  letters,
  guide,
  setGuide,
  onDone,
  onQuit,
}: {
  word: string;
  letters: SignEntry[];
  guide: boolean;
  setGuide: (g: boolean) => void;
  onDone: (marks: Mark[], ms: number) => void;
  onQuit: () => void;
}) {
  const chars = word.replace(/ /g, '').split('');
  const signs = chars.map((ch) => letters.find((s) => s.en === ch));
  const [marks, setMarks] = useState<Mark[]>(() => chars.map(() => 'todo'));
  const [active, setActive] = useState<number | null>(null);
  const [miss, setMiss] = useState<CheckOutcome | null>(null);
  const [tries, setTries] = useState(0);
  const cam = useSignCheck(true, LETTER_TIMEOUT_MS);
  const t0 = useRef(0);
  const alive = useRef(true);
  const skipping = useRef(false);
  const marksRef = useRef(marks);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const setMark = (i: number, m: Mark) => {
    marksRef.current = marksRef.current.map((x, k) => (k === i ? m : x));
    setMarks(marksRef.current);
  };

  const finish = () => onDone(marksRef.current, performance.now() - t0.current);

  const spell = async (i: number, attempt: number) => {
    if (i >= chars.length) return finish();
    setActive(i);
    setMiss(null);
    setTries(attempt);
    const sign = signs[i];
    if (!sign?.hasReference) {
      // no hand-shape template for this letter yet: skip it rather than block the word
      setMark(i, 'skipped');
      return spell(i + 1, 0);
    }
    const o = await cam.check(sign);
    if (!alive.current) return;
    if (skipping.current) {
      skipping.current = false;
      setMark(i, 'skipped');
      cam.reset();
      return spell(i + 1, 0);
    }
    if (!o.unchecked) recordAttempt(sign.id, o.passed);
    if (o.passed) {
      setMark(i, attempt ? 'retry' : 'clean');
      await new Promise((r) => setTimeout(r, NEXT_DELAY_MS));
      if (!alive.current) return;
      cam.reset();
      return spell(i + 1, 0);
    }
    setMiss(o);
  };

  const begin = () => {
    t0.current = performance.now();
    spell(0, 0);
  };
  const skip = () => {
    if (active === null) return;
    if (cam.phase === 'holding') {
      skipping.current = true;
      cam.stop();
    } else {
      setMark(active, 'skipped');
      cam.reset();
      spell(active + 1, 0);
    }
  };

  const sign = active !== null ? signs[active] : signs[0];
  const ch = active !== null ? chars[active] : chars[0];
  const sameAsBefore = active !== null && active > 0 && chars[active - 1] === ch;
  const done = marks.filter((m) => m !== 'todo').length;
  const showGuide = guide || !!miss;

  return (
    <>
      <Bar
        left={`FINGERSPELLING · ${word}`}
        right={`LETTER ${Math.min(chars.length, (active ?? 0) + 1)} OF ${chars.length}`}
      />
      <div className="h-1.5 bg-paper-ochre" aria-hidden="true">
        <div className="h-full bg-accent transition-all duration-surface-enter" style={{ width: `${(100 * done) / chars.length}%` }} />
      </div>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <Tiles word={word} marks={marks} active={active ?? undefined} />
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>{active === null ? 'GET READY' : sameAsBefore ? 'SAME LETTER AGAIN' : 'SIGN THE LETTER'}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">{active === null ? word : ch}</h1>
            </div>

            <div aria-live="polite" className="flex flex-col items-start gap-gutter-sm">
              {active === null ? (
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">Press Start, then make the hand shape for each letter and hold it still. The next letter comes up by itself.</p>
              ) : miss ? (
                miss.unchecked ? (
                  <p className="font-body text-body-md text-ink-coffee max-w-prose">{miss.reason ?? 'This letter could not be checked.'}</p>
                ) : (
                  <>
                    <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label bg-warning text-on-warning">
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">pan_tool</span>
                      <span>Not quite {ch} yet.</span>
                    </span>
                    {miss.shape?.tip && <p className="font-body text-body-md text-ink-coffee max-w-prose">Tip: {miss.shape.tip}</p>}
                  </>
                )
              ) : marks[active] !== 'todo' ? (
                <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label bg-success text-on-success">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>
                  <span>{ch} done!</span>
                </span>
              ) : (
                <>
                  <span role="status" className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label ${cam.shape?.ok ? 'bg-success text-on-success' : 'bg-warning text-on-warning'}`}>
                    <span>{cam.status !== 'live' ? 'Opening camera…' : cam.shape?.ok ? 'That’s it, hold still…' : cam.shape ? cam.shape.tip : 'Show your hand in the mirror.'}</span>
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
                  {sameAsBefore && <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">Drop your hand for a moment, then make {ch} again.</p>}
                </>
              )}
              {cam.error && <p className="font-body text-body-md text-light-error max-w-prose">Camera problem: {cam.error}. Allow camera access (the site must be on https or localhost).</p>}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              {active === null ? (
                <button type="button" onClick={begin} disabled={cam.status === 'starting'} className={BTN_PRIMARY}>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                  <span>{cam.status === 'starting' ? 'Opening camera…' : 'Start'}</span>
                </button>
              ) : miss ? (
                <>
                  <button type="button" onClick={() => spell(active, tries + 1)} className={BTN_PRIMARY}>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
                    <span>Try {ch} Again</span>
                  </button>
                  <button type="button" onClick={skip} className={BTN_SECONDARY}>
                    Skip {ch}
                  </button>
                </>
              ) : (
                <button type="button" onClick={skip} disabled={marks[active] !== 'todo'} className={BTN_SECONDARY}>
                  Skip This Letter
                </button>
              )}
              <button type="button" aria-pressed={guide} onClick={() => setGuide(!guide)} className={CHIP(guide)}>
                {guide ? 'HIDE HAND SHAPE' : 'SHOW HAND SHAPE'}
              </button>
            </div>
            <button type="button" onClick={onQuit} className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
              Stop spelling
            </button>
          </div>

          <div className="lg:col-span-7 relative flex items-center justify-center min-h-[460px] py-gutter-lg">
            <div className="relative w-[340px] h-[340px] md:w-[410px] md:h-[410px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)] bg-paper-ochre">
              <video ref={cam.videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover -scale-x-100" />
              <canvas ref={cam.canvasRef} className="absolute inset-0 w-full h-full object-cover -scale-x-100 pointer-events-none" />
              <div className="absolute inset-4 rounded-full border-2 border-dashed border-paper-parchment/80 pointer-events-none" />
              {(cam.phase === 'holding' || cam.phase === 'done') && (
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" aria-hidden="true">
                  <circle cx="50" cy="50" r="48" fill="none" stroke={cam.shape?.ok ? '#3F7D4E' : '#C84B31'} strokeWidth="3" strokeDasharray={`${cam.held * 301.6} 301.6`} strokeLinecap="round" />
                </svg>
              )}
              {active !== null && (
                <div className="absolute top-5 inset-x-0 flex justify-center pointer-events-none">
                  <span className="font-display text-display-md text-paper-parchment drop-shadow-[0_2px_6px_rgba(37,25,22,0.6)]">{ch}</span>
                </div>
              )}
              <div className="absolute bottom-5 inset-x-0 flex justify-center">
                <span className="px-gutter-md py-gutter-xs font-label text-label-sm bg-ink-coffee text-paper-parchment">
                  {cam.phase === 'holding' ? `HOLD ${Math.round(cam.held * 100)}%` : cam.status === 'starting' ? 'LOADING…' : 'LIVE MIRROR'}
                </span>
              </div>
            </div>

            {showGuide && sign && (
              <div className="absolute -bottom-2 right-2 md:right-6 w-[170px] md:w-[200px] bg-paper-parchment p-gutter-sm pb-gutter-md rotate-3 shadow-[0_10px_24px_rgba(37,25,22,0.18)]">
                <div className="aspect-square overflow-hidden bg-paper-ochre">
                  <HandShapeVisual sign={sign} />
                </div>
                <div className="pt-gutter-sm">
                  <span className="font-label text-label-sm text-ink-coffee">HAND SHAPE: {ch}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Summary({ word, marks, ms, letters, onAgain, onNew }: { word: string; marks: Mark[]; ms: number; letters: SignEntry[]; onAgain: () => void; onNew: () => void }) {
  const chars = word.replace(/ /g, '').split('');
  const clean = marks.filter((m) => m === 'clean').length;
  const matched = clean + marks.filter((m) => m === 'retry').length;
  const toPractise = [...new Set(chars.filter((_, i) => marks[i] !== 'clean'))];
  const secs = Math.round(ms / 1000);
  return (
    <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
      <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <Kicker>FINGERSPELLING RESULT</Kicker>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">{clean === chars.length ? `You Spelled ${word}!` : matched === chars.length ? 'Spelled It, With a Retry or Two' : 'Good Try!'}</h1>
        </div>
        <Tiles word={word} marks={marks} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {[
            { n: `${matched}/${chars.length}`, label: 'LETTERS SIGNED' },
            { n: clean, label: 'FIRST TRY' },
            { n: chars.length - matched, label: 'SKIPPED' },
            { n: `${secs} s`, label: 'TIME' },
          ].map((s, k) => (
            <div key={s.label} className={`p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${k % 2 ? 'bg-paper-ochre rotate-1' : 'bg-paper-parchment -rotate-1'}`}>
              <div className="font-display text-display-md text-ink-coffee">{s.n}</div>
              <div className="font-label text-label-sm text-light-primary">{s.label}</div>
            </div>
          ))}
        </div>
        {toPractise.length > 0 && (
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-ink-coffee">PRACTISE THESE LETTERS</span>
            <div className="flex flex-wrap gap-gutter-sm">
              {toPractise.map((c) => {
                const s = letters.find((l) => l.en === c);
                return s ? (
                  <Link key={c} to={`/practice?sign=${s.id}`} className={CHIP(false)}>
                    {c}
                  </Link>
                ) : null;
              })}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-gutter-md">
          <button type="button" onClick={onAgain} className={BTN_PRIMARY}>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
            Spell {word} Again
          </button>
          <button type="button" onClick={onNew} className={BTN_SECONDARY}>
            New Word
          </button>
          <Link to="/progress" className={BTN_SECONDARY}>
            See My Progress
          </Link>
        </div>
      </div>
    </section>
  );
}
