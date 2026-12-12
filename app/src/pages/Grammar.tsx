import { Link, useSearchParams } from 'react-router-dom';
import GlossTiles from '../components/GlossTiles';
import { defaultPlan, useLexicon } from '../lib/glossPlan';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, Kicker, TornNote } from '../components/ui';
import { toGloss } from '../data/gloss';
import { GRAMMAR } from '../data/grammar';
import { useProgress } from '../lib/progress';

/** ISL grammar in short lessons; every example can be signed in the Sentence Builder. */
export default function Grammar() {
  const [params] = useSearchParams();
  const { meta } = useProgress();
  const { catalog, lex } = useLexicon();
  const signed = new Set((meta.sentences ?? []).map((r) => r.english));
  const i = GRAMMAR.findIndex((l) => l.id === params.get('l'));
  const tried = (id: string) => GRAMMAR.find((l) => l.id === id)!.examples.filter((e) => signed.has(e.en)).length;

  if (i < 0)
    return (
      <>
        <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
          <div className="max-w-7xl mx-auto flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>ISL GRAMMAR · {GRAMMAR.length} SHORT LESSONS</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">How ISL Sentences Work</h1>
            </div>
            <TornNote>Indian Sign Language has its own grammar. These lessons cover the patterns you will use every day. Each example can be signed straight away in the Sentence Builder.</TornNote>
            <Link to="/sentences" className={BTN_PRIMARY}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit_note</span>
              Open Sentence Builder
            </Link>
          </div>
        </section>
        <Bar left="LESSONS" right="ABOUT 2 MINUTES EACH" />
        <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
          <ol className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {GRAMMAR.map((l, k) => {
              const n = tried(l.id);
              return (
                <li key={l.id}>
                  <Link to={`/grammar?l=${l.id}`} className={`group h-full flex gap-gutter-md items-start p-gutter-md shadow-[0_8px_18px_rgba(37,25,22,0.1)] hover:-rotate-1 transition-transform duration-surface-enter ${k % 2 ? 'bg-paper-ochre' : 'bg-paper-peach'}`}>
                    <span className="material-symbols-outlined text-[40px] text-light-primary shrink-0" aria-hidden="true">{l.icon}</span>
                    <span className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-primary">
                        LESSON {k + 1} · {n}/{l.examples.length} EXAMPLES SIGNED
                      </span>
                      <span className="font-headline text-headline-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">{l.title}</span>
                      <span className="font-body text-body-md text-light-on-surface-variant">{l.short}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      </>
    );

  const l = GRAMMAR[i];
  const prev = GRAMMAR[i - 1];
  const next = GRAMMAR[i + 1];
  return (
    <>
      <Bar left={`ISL GRAMMAR · LESSON ${i + 1} OF ${GRAMMAR.length}`} right={<Link to="/grammar" className="underline underline-offset-4">ALL LESSONS</Link>} />
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
            <span className="material-symbols-outlined text-[56px] text-light-primary" aria-hidden="true">{l.icon}</span>
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>{l.short}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">{l.title}</h1>
            </div>
            {l.body.map((p) => (
              <p key={p} className="font-body text-body-lg text-ink-coffee max-w-prose">
                {p}
              </p>
            ))}
            {l.face && (
              <div className="flex gap-gutter-md items-center bg-paper-ochre p-gutter-md -rotate-1">
                <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">face</span>
                <span className="font-body text-body-md text-ink-coffee">
                  <strong className="font-label text-label-sm">FACE: </strong>
                  {l.face}
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-md text-ink-coffee">Examples</h2>
            {l.examples.map((e) => {
              const r = lex ? toGloss(e.en, lex) : null;
              return (
                <div key={e.en} className="flex flex-col gap-gutter-sm bg-paper-parchment p-gutter-lg shadow-[0_10px_24px_rgba(37,25,22,0.1)]">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-lg text-ink-coffee">{e.en}</span>
                    {signed.has(e.en) && (
                      <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-success">
                        <span className="material-symbols-outlined text-label-lg" aria-hidden="true">check_circle</span>SIGNED
                      </span>
                    )}
                  </div>
                  {r && catalog ? <GlossTiles result={r} plans={r.tokens.map((t) => defaultPlan(t, catalog))} size="sm" /> : <span className="font-headline text-title-md">{e.gloss}</span>}
                  <Link to={`/sentences?s=${encodeURIComponent(e.en)}`} className="self-start font-label text-label-sm text-light-primary underline underline-offset-4 hover:text-ink-coffee">
                    SIGN THIS SENTENCE →
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <div className="bg-paper-parchment px-gutter-lg md:px-page-margin py-gutter-xl">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between gap-gutter-md">
          {prev ? (
            <Link to={`/grammar?l=${prev.id}`} className={BTN_SECONDARY}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/grammar?l=${next.id}`} className={BTN_PRIMARY}>
              {next.title}
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </Link>
          ) : (
            <Link to="/sentences" className={BTN_PRIMARY}>
              Build Your Own Sentence
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
