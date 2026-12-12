import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GlossTiles from '../components/GlossTiles';
import { defaultPlan, useGloss, useLexicon, type TokenMark, type TokenPlan } from '../lib/glossPlan';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, CHIP, Kicker, TornNote } from '../components/ui';
import { resultLabel } from '../assess';
import { FINGERS } from '../assess/handshape';
import type { SignEntry } from '../data/catalog';
import { glossLine, type GlossResult, type GlossToken } from '../data/gloss';
import { GRAMMAR } from '../data/grammar';
import { SENTENCE_TOPICS, SENTENCES } from '../data/sentences';
import { FRAMING_TIP } from '../lib/framing';
import { recordAttempt, recordSentence, useProgress } from '../lib/progress';
import { useSignCheck, type CheckOutcome } from '../lib/useSignCheck';

const MAX_CHARS = 120;
const NEXT_DELAY_MS = 900;

/** Sentence Builder: English → ISL order with the reasons, then sign it word by word with feedback. */
export default function Sentences() {
  const { catalog, lex } = useLexicon();
  const { meta } = useProgress();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('s') ?? '');
  const [topic, setTopic] = useState<string>(SENTENCE_TOPICS[0]);
  const [playing, setPlaying] = useState<{ result: GlossResult; plans: TokenPlan[]; run: number } | null>(null);
  const [summary, setSummary] = useState<{ result: GlossResult; plans: TokenPlan[]; marks: TokenMark[]; ms: number } | null>(null);
  const result = useGloss(text, lex);
  // the learner can switch words without a sign between fingerspell and skip; reset when the sentence changes
  const [override, setOverride] = useState<{ text: string; plans: TokenPlan[] } | null>(null);
  const plans = useMemo(
    () => (override && override.text === text ? override.plans : result && catalog ? result.tokens.map((t) => defaultPlan(t, catalog)) : []),
    [override, text, result, catalog],
  );
  const setPlans = (p: TokenPlan[]) => setOverride({ text, plans: p });
  const sentences = meta.sentences ?? [];
  const linked = params.get('s');

  if (!catalog || !lex) return <section className="bg-paper-peach px-gutter-lg py-section font-label text-label-lg">Loading signs…</section>;

  const start = (r: GlossResult, p: TokenPlan[]) => {
    setSummary(null);
    setPlaying({ result: r, plans: p, run: Date.now() });
  };

  if (playing)
    return (
      <Play
        key={playing.run}
        result={playing.result}
        plans={playing.plans}
        catalog={catalog}
        onDone={(marks, ms) => {
          const used = playing.plans.map((p, i) => ({ p, m: marks[i] })).filter((x) => x.p !== 'skip');
          recordSentence({
            at: Date.now(),
            english: playing.result.english,
            gloss: glossLine(playing.result),
            total: used.length,
            clean: used.filter((x) => x.m === 'clean').length,
            matched: used.filter((x) => x.m === 'clean' || x.m === 'retry').length,
            skipped: used.filter((x) => x.m === 'skipped').length,
            ms,
          });
          setSummary({ result: playing.result, plans: playing.plans, marks, ms });
          setPlaying(null);
        }}
        onQuit={() => setPlaying(null)}
      />
    );
  if (summary)
    return (
      <Summary
        {...summary}
        catalog={catalog}
        onAgain={() => start(summary.result, summary.plans)}
        onNew={() => {
          setSummary(null);
          setText('');
          if (linked) setParams({});
        }}
      />
    );

  const signable = plans.filter((p) => p !== 'skip').length;
  const recent = [...new Map([...sentences].reverse().map((r) => [r.english, r])).values()].slice(0, 6);

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>SENTENCE BUILDER · {sentences.length} SENTENCE{sentences.length === 1 ? '' : 'S'} SIGNED</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Sign Whole Sentences</h1>
            </div>
            <TornNote>ISL is not English word for word. Type a sentence and SignSetu puts it in ISL order, shows you why, and then checks each sign as you go.</TornNote>

            <form
              className="flex flex-col gap-gutter-sm w-full"
              onSubmit={(e) => {
                e.preventDefault();
                if (result && signable) start(result, plans);
              }}
            >
              <label htmlFor="sentence" className="font-label text-label-sm text-ink-coffee">
                ENGLISH SENTENCE
              </label>
              <textarea
                id="sentence"
                rows={2}
                value={text}
                maxLength={MAX_CHARS}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (result && signable) start(result, plans);
                  }
                }}
                placeholder="e.g. Tomorrow my father will come."
                spellCheck
                className="w-full resize-none bg-paper-parchment border-2 border-ink-coffee px-gutter-md py-gutter-md font-body text-body-lg text-ink-coffee placeholder:text-light-on-surface-variant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              />
              <p className="font-body text-body-md text-light-on-surface-variant">Short, simple sentences work best. Or pick one below.</p>
            </form>

            <div className="flex flex-col gap-gutter-sm w-full">
              <span className="font-label text-label-sm text-ink-coffee">EVERYDAY SENTENCES</span>
              <div role="tablist" aria-label="Sentence topics" className="flex flex-wrap gap-gutter-xs">
                {SENTENCE_TOPICS.map((t) => (
                  <button key={t} role="tab" aria-selected={topic === t} type="button" onClick={() => setTopic(t)} className={CHIP(topic === t)}>
                    {t.toUpperCase()}
                  </button>
                ))}
              </div>
              <ul className="flex flex-col gap-gutter-xs">
                {SENTENCES.filter((s) => s.topic === topic).map((s) => {
                  const done = sentences.some((r) => r.english === s.en);
                  return (
                    <li key={s.en}>
                      <button
                        type="button"
                        onClick={() => setText(s.en)}
                        className={`w-full flex items-center justify-between gap-gutter-md text-left px-gutter-md py-gutter-sm border-2 transition-colors duration-state-change ${text === s.en ? 'border-accent bg-paper-parchment' : 'border-transparent bg-paper-parchment/60 hover:bg-paper-parchment'}`}
                      >
                        <span className="font-body text-body-md text-ink-coffee">{s.en}</span>
                        <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                          {done && <span className="material-symbols-outlined text-label-lg text-success align-middle mr-1" aria-label="signed before">check_circle</span>}
                          {s.gloss}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {result && result.tokens.length ? (
              <Preview result={result} plans={plans} setPlans={setPlans} onStart={() => start(result, plans)} />
            ) : (
              <div className="flex flex-col gap-gutter-md bg-paper-parchment p-gutter-lg shadow-[0_10px_24px_rgba(37,25,22,0.1)] rotate-1">
                <Kicker>HOW IT WORKS</Kicker>
                <ol className="flex flex-col gap-gutter-sm font-body text-body-lg text-ink-coffee list-decimal pl-gutter-lg">
                  <li>Type a sentence in English, or pick an everyday one.</li>
                  <li>See it in ISL order, with each change explained.</li>
                  <li>Sign it in the mirror, one sign at a time. Each sign is checked like in Practice Studio.</li>
                </ol>
                {recent.length > 0 && (
                  <>
                    <span className="font-label text-label-sm text-ink-coffee pt-gutter-sm">YOUR RECENT SENTENCES</span>
                    <ul className="flex flex-col gap-gutter-xs">
                      {recent.map((r) => (
                        <li key={r.at}>
                          <button type="button" onClick={() => setText(r.english)} className="w-full flex items-center justify-between gap-gutter-md text-left bg-paper-peach px-gutter-md py-gutter-sm hover:bg-paper-ochre">
                            <span className="font-body text-body-md text-ink-coffee">{r.english}</span>
                            <span className={`font-label text-label-sm ${r.clean === r.total ? 'text-success' : 'text-light-on-surface-variant'}`}>
                              {r.matched}/{r.total} signs
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <Bar left="ISL GRAMMAR IN 8 SHORT LESSONS" right={<Link to="/grammar" className="underline underline-offset-4">SEE ALL</Link>} />
      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <ul className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {GRAMMAR.map((l, i) => (
            <li key={l.id}>
              <Link to={`/grammar?l=${l.id}`} className={`group h-full flex flex-col gap-gutter-xs p-gutter-md shadow-[0_8px_18px_rgba(37,25,22,0.1)] hover:-rotate-1 transition-transform duration-surface-enter ${i % 2 ? 'bg-paper-ochre' : 'bg-paper-peach'}`}>
                <span className="material-symbols-outlined text-[32px] text-light-primary" aria-hidden="true">{l.icon}</span>
                <span className="font-label text-label-sm text-light-primary">LESSON {i + 1}</span>
                <span className="font-title text-title-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">{l.title}</span>
                <span className="font-body text-body-md text-light-on-surface-variant">{l.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const RULE_ICON: Record<string, string> = Object.fromEntries(GRAMMAR.map((g) => [g.rule, g.icon]));
const RULE_LESSON: Record<string, string> = Object.fromEntries(GRAMMAR.map((g) => [g.rule, g.id]));

function Preview({ result, plans, setPlans, onStart }: { result: GlossResult; plans: TokenPlan[]; setPlans: (p: TokenPlan[]) => void; onStart: () => void }) {
  const signable = plans.filter((p) => p !== 'skip').length;
  const missing = result.tokens.filter((_, i) => plans[i] !== 'sign');
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-md bg-paper-parchment p-gutter-lg shadow-[0_10px_24px_rgba(37,25,22,0.12)]">
        <span className="font-label text-label-sm text-light-on-surface-variant">ENGLISH</span>
        <p className="font-body text-body-lg text-ink-coffee">{result.english}</p>
        <span className="font-label text-label-sm text-light-primary">IN ISL ORDER</span>
        <GlossTiles result={result} plans={plans} onToggle={(i) => setPlans(plans.map((p, k) => (k === i ? (p === 'spell' ? 'skip' : 'spell') : p)))} />
        {missing.length > 0 && (
          <p className="font-body text-body-md text-light-on-surface-variant">
            {missing.map((t) => t.gloss).join(', ')} {missing.length === 1 ? 'has' : 'have'} no recorded sign in SignSetu yet. Tap a card to fingerspell it or leave it out.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
          <button type="button" onClick={onStart} disabled={!signable} className={BTN_PRIMARY}>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">sign_language</span>
            <span>Sign This Sentence</span>
          </button>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {signable} SIGN{signable === 1 ? '' : 'S'} TO MAKE
          </span>
        </div>
      </div>

      {result.steps.length > 0 && (
        <div className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-ink-coffee">Why This Order?</h2>
          <ul className="flex flex-col gap-gutter-sm">
            {result.steps.map((s) => (
              <li key={s.text} className="flex gap-gutter-md items-start bg-paper-parchment/70 p-gutter-sm">
                <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">{RULE_ICON[s.rule] ?? 'lightbulb'}</span>
                <span className="font-body text-body-md text-ink-coffee">
                  {s.text}{' '}
                  {RULE_LESSON[s.rule] && (
                    <Link to={`/grammar?l=${RULE_LESSON[s.rule]}`} className="font-label text-label-sm text-light-primary underline underline-offset-4 whitespace-nowrap">
                      LESSON
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {result.face.length > 0 && <FaceCues face={result.face} />}
      <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
        This order comes from simple rules about common ISL grammar, so treat it as a close guide, not a perfect translation. Real signers also use space, facial expression and direction, and signs vary between regions.
      </p>
    </div>
  );
}

function FaceCues({ face }: { face: string[] }) {
  return (
    <div className="flex gap-gutter-md items-start bg-paper-ochre p-gutter-md -rotate-1">
      <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">face</span>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-sm text-ink-coffee">USE YOUR FACE TOO</span>
        {face.map((f) => (
          <p key={f} className="font-body text-body-md text-ink-coffee">
            {f}
          </p>
        ))}
      </div>
    </div>
  );
}

/** One thing to sign: a word's sign, or one letter of a fingerspelled word. */
interface Item {
  token: number;
  sign: SignEntry;
  /** letter position when fingerspelling */
  letter?: number;
}

function buildItems(tokens: GlossToken[], plans: TokenPlan[], catalog: SignEntry[]): Item[] {
  const out: Item[] = [];
  tokens.forEach((t, i) => {
    if (plans[i] === 'sign') {
      const s = catalog.find((c) => c.id === t.signId);
      if (s) out.push({ token: i, sign: s });
    } else if (plans[i] === 'spell') {
      t.gloss.split('').forEach((ch, k) => {
        const s = catalog.find((c) => c.category === 'Alphabet' && c.en === ch);
        if (s) out.push({ token: i, sign: s, letter: k });
      });
    }
  });
  return out;
}

function Play({
  result,
  plans,
  catalog,
  onDone,
  onQuit,
}: {
  result: GlossResult;
  plans: TokenPlan[];
  catalog: SignEntry[];
  onDone: (marks: TokenMark[], ms: number) => void;
  onQuit: () => void;
}) {
  const tokens = result.tokens;
  const items = useMemo(() => buildItems(tokens, plans, catalog), [tokens, plans, catalog]);
  const [marks, setMarks] = useState<TokenMark[]>(() => plans.map((p) => (p === 'skip' ? 'skipped' : 'todo')));
  const [pos, setPos] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [auto, setAuto] = useState(true);
  const [watch, setWatch] = useState(true);
  const cam = useSignCheck(true, 12000);
  const t0 = useRef(0);
  const alive = useRef(true);
  const marksRef = useRef(marks);
  /** tokens that needed a retry (any letter, for fingerspelled words) */
  const retried = useRef(new Set<number>());
  const autoRef = useRef(auto);
  useEffect(() => {
    autoRef.current = auto;
  }, [auto]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const setMark = (i: number, m: TokenMark) => {
    marksRef.current = marksRef.current.map((x, k) => (k === i ? m : x));
    setMarks(marksRef.current);
  };
  const finish = () => onDone(marksRef.current, performance.now() - t0.current);

  /** move on from item p; mark its word when the word is complete */
  const advance = (p: number, passed: boolean) => {
    const it = items[p];
    const lastOfWord = items[p + 1]?.token !== it.token;
    if (!passed) {
      // skipping one letter or a sign skips the whole word
      setMark(it.token, 'skipped');
      let q = p + 1;
      while (items[q]?.token === it.token) q++;
      return go(q, true);
    }
    if (lastOfWord) setMark(it.token, retried.current.has(it.token) ? 'retry' : 'clean');
    go(p + 1, autoRef.current);
  };

  const go = (p: number, run: boolean) => {
    setOutcome(null);
    cam.reset();
    if (p >= items.length) return finish();
    setPos(p);
    if (run) check(p);
  };

  const check = async (p: number) => {
    setOutcome(null);
    const it = items[p];
    if (!it.sign.hasReference) {
      // a sign with only a picture so far: the learner signs it and moves on
      setOutcome({ passed: false, unchecked: true, reason: 'This sign has a picture but no recording to check against yet. Sign it, then press Next.' });
      return;
    }
    const o = await cam.check(it.sign);
    if (!alive.current) return;
    if (!o.unchecked) recordAttempt(it.sign.id, o.passed);
    setOutcome(o);
    if (o.passed) {
      await new Promise((r) => setTimeout(r, NEXT_DELAY_MS));
      if (!alive.current) return;
      advance(p, true);
    }
  };

  const begin = () => {
    t0.current = performance.now();
    go(0, true);
  };

  const it = pos !== null ? items[pos] : items[0];
  const tok = it ? tokens[it.token] : undefined;
  const isStatic = it?.sign.kind === 'static';
  const busy = cam.phase === 'framing' || cam.phase === 'countdown' || cam.phase === 'recording' || cam.phase === 'checking';
  const done = marks.filter((m) => m !== 'todo').length;
  const label =
    cam.phase === 'holding' ? 'Give Up' : cam.phase === 'framing' ? 'Waiting for you to be in frame…' : cam.phase === 'countdown' ? `Get ready… ${cam.count}` : cam.phase === 'recording' ? `Sign now (${cam.recSeconds} s)…` : cam.phase === 'checking' ? 'Checking…' : 'Check Me';

  if (!items.length || !it || !tok)
    return (
      <section className="bg-paper-peach px-gutter-lg py-section flex flex-col items-start gap-gutter-md max-w-7xl mx-auto">
        <p className="font-body text-body-lg">None of these words can be signed yet.</p>
        <button type="button" onClick={onQuit} className={BTN_SECONDARY}>
          Back
        </button>
      </section>
    );

  return (
    <>
      <Bar left={`SENTENCE · ${glossLine(result)}`} right={`SIGN ${Math.min(tokens.length, it.token + 1)} OF ${tokens.length}`} />
      <div className="h-1.5 bg-paper-ochre" aria-hidden="true">
        <div className="h-full bg-accent transition-all duration-surface-enter" style={{ width: `${(100 * done) / tokens.length}%` }} />
      </div>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <GlossTiles result={result} plans={plans} marks={marks} active={pos ?? undefined} size="sm" />
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>{pos === null ? 'GET READY' : it.letter !== undefined ? `FINGERSPELL ${tok.gloss} · LETTER ${it.letter + 1} OF ${tok.gloss.length}` : `SIGN ${it.token + 1}`}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">{pos === null ? 'Ready?' : it.letter !== undefined ? it.sign.en : tok.gloss}</h1>
              {pos !== null && it.letter === undefined && tok.gloss.toLowerCase() !== tok.from && <span className="font-label text-label-sm text-light-on-surface-variant">FROM “{tok.from.toUpperCase()}”</span>}
              {pos !== null && tok.approx && it.letter === undefined && <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">{tok.approx}</p>}
            </div>

            <div aria-live="polite" className="flex flex-col items-start gap-gutter-sm">
              {pos === null ? (
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
                  Sit back so your head, shoulders and hands are in the mirror. Each sign gets a 3-2-1 countdown, then you sign it once. Letters are checked by holding the hand shape still.
                </p>
              ) : outcome ? (
                outcome.unchecked ? (
                  <p className="font-body text-body-md text-ink-coffee max-w-prose">{outcome.reason ?? 'This sign could not be checked.'}</p>
                ) : (
                  <>
                    <span role="status" className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs font-label ${outcome.passed ? 'bg-success text-on-success' : 'bg-warning text-on-warning'}`}>
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">{outcome.passed ? 'check_circle' : 'pan_tool'}</span>
                      <span>{outcome.passed ? 'Good!' : 'Not quite.'}</span>
                    </span>
                    {!outcome.passed && (outcome.feedback?.tip || outcome.shape?.tip) && <p className="font-body text-body-md text-ink-coffee max-w-prose">Tip: {outcome.feedback?.tip ?? outcome.shape?.tip}</p>}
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
              ) : null}
              {cam.error && <p className="font-body text-body-md text-light-error max-w-prose">Camera problem: {cam.error}. Allow camera access (the site must be on https or localhost).</p>}
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md">
              {pos === null ? (
                <button type="button" onClick={begin} disabled={cam.status === 'starting'} className={BTN_PRIMARY}>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                  <span>{cam.status === 'starting' ? 'Opening camera…' : 'Start'}</span>
                </button>
              ) : outcome && !outcome.passed ? (
                <>
                  {it.sign.hasReference && (
                    <button
                      type="button"
                      onClick={() => {
                        retried.current.add(it.token);
                        check(pos);
                      }}
                      className={BTN_PRIMARY}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
                      <span>Try Again</span>
                    </button>
                  )}
                  <button type="button" onClick={() => advance(pos, false)} className={it.sign.hasReference ? BTN_SECONDARY : BTN_PRIMARY}>
                    {!it.sign.hasReference ? 'Next' : it.letter !== undefined ? `Skip ${tok.gloss}` : 'Skip This Sign'}
                  </button>
                </>
              ) : !outcome ? (
                <button type="button" onClick={cam.phase === 'holding' ? cam.stop : () => check(pos)} disabled={busy || cam.status === 'starting'} className={BTN_PRIMARY}>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">videocam</span>
                  <span>{cam.status === 'starting' ? 'Opening camera…' : label}</span>
                </button>
              ) : null}
              <button type="button" aria-pressed={watch} onClick={() => setWatch(!watch)} className={CHIP(watch)}>
                {watch ? 'HIDE GUIDE' : 'SHOW GUIDE'}
              </button>
              <button type="button" aria-pressed={auto} onClick={() => setAuto(!auto)} className={CHIP(auto)}>
                {auto ? '✓ ' : ''}AUTO NEXT
              </button>
            </div>
            {result.face.length > 0 && <FaceCues face={result.face} />}
            <button type="button" onClick={onQuit} className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
              Stop this sentence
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
              {pos !== null && (
                <div className="absolute top-5 inset-x-0 flex justify-center pointer-events-none">
                  <span className="font-headline text-headline-md text-paper-parchment drop-shadow-[0_2px_6px_rgba(37,25,22,0.6)]">{it.letter !== undefined ? it.sign.en : tok.gloss}</span>
                </div>
              )}
              <div className="absolute bottom-5 inset-x-0 flex justify-center">
                <span className={`px-gutter-md py-gutter-xs font-label text-label-sm ${cam.phase === 'recording' ? 'bg-accent text-paper-parchment' : 'bg-ink-coffee text-paper-parchment'}`}>
                  {cam.phase === 'recording' ? '● RECORDING' : !isStatic && cam.status === 'live' && cam.framing && cam.framing !== 'ok' ? 'SIT BACK' : cam.phase === 'holding' ? `HOLD ${Math.round(cam.held * 100)}%` : cam.status === 'starting' ? 'LOADING…' : 'LIVE MIRROR'}
                </span>
              </div>
            </div>

            {watch && (
              <div className="absolute -bottom-2 right-2 md:right-6 w-[180px] md:w-[210px] bg-paper-parchment p-gutter-sm pb-gutter-md rotate-3 shadow-[0_10px_24px_rgba(37,25,22,0.18)]">
                <div className="aspect-square overflow-hidden bg-paper-ochre">
                  <SignVisual key={it.sign.id} sign={it.sign} preferGuide />
                </div>
                <div className="pt-gutter-sm">
                  <span className="font-label text-label-sm text-ink-coffee">GUIDE: {it.sign.en.toUpperCase()}</span>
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
  result,
  plans,
  marks,
  ms,
  catalog,
  onAgain,
  onNew,
}: {
  result: GlossResult;
  plans: TokenPlan[];
  marks: TokenMark[];
  ms: number;
  catalog: SignEntry[];
  onAgain: () => void;
  onNew: () => void;
}) {
  const used = plans.map((p, i) => ({ p, m: marks[i], t: result.tokens[i] })).filter((x) => x.p !== 'skip');
  const clean = used.filter((x) => x.m === 'clean').length;
  const matched = clean + used.filter((x) => x.m === 'retry').length;
  const toPractise = used.filter((x) => x.p === 'sign' && x.m !== 'clean').map((x) => catalog.find((c) => c.id === x.t.signId)).filter((s): s is SignEntry => !!s);
  const lessons = GRAMMAR.filter((g) => result.steps.some((s) => s.rule === g.rule));
  return (
    <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
      <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <Kicker>SENTENCE RESULT</Kicker>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">{clean === used.length ? 'Signed It Perfectly!' : matched === used.length ? 'Signed It, With a Retry or Two' : 'Good Try!'}</h1>
          <p className="font-body text-body-lg text-light-on-surface-variant">“{result.english}”</p>
        </div>
        <GlossTiles result={result} plans={plans} marks={marks} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {[
            { n: `${matched}/${used.length}`, label: 'SIGNS MATCHED' },
            { n: clean, label: 'FIRST TRY' },
            { n: used.length - matched, label: 'SKIPPED' },
            { n: `${Math.round(ms / 1000)} s`, label: 'TIME' },
          ].map((s, k) => (
            <div key={s.label} className={`p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${k % 2 ? 'bg-paper-ochre rotate-1' : 'bg-paper-parchment -rotate-1'}`}>
              <div className="font-display text-display-md text-ink-coffee">{s.n}</div>
              <div className="font-label text-label-sm text-light-primary">{s.label}</div>
            </div>
          ))}
        </div>
        {toPractise.length > 0 && (
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-ink-coffee">PRACTISE THESE SIGNS ON THEIR OWN</span>
            <div className="flex flex-wrap gap-gutter-sm">
              {toPractise.map((s) => (
                <Link key={s.id} to={`/practice?sign=${s.id}`} className={CHIP(false)}>
                  {s.en.toUpperCase()}
                </Link>
              ))}
            </div>
          </div>
        )}
        {lessons.length > 0 && (
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-ink-coffee">GRAMMAR IN THIS SENTENCE</span>
            <div className="flex flex-wrap gap-gutter-sm">
              {lessons.map((l) => (
                <Link key={l.id} to={`/grammar?l=${l.id}`} className={CHIP(false)}>
                  {l.title.toUpperCase()}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-gutter-md">
          <button type="button" onClick={onAgain} className={BTN_PRIMARY}>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
            Sign It Again
          </button>
          <button type="button" onClick={onNew} className={BTN_SECONDARY}>
            New Sentence
          </button>
          <Link to="/progress" className={BTN_SECONDARY}>
            See My Progress
          </Link>
        </div>
      </div>
    </section>
  );
}
