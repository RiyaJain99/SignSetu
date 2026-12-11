import { Link } from 'react-router-dom';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, Kicker, TornNote } from '../components/ui';
import { useMode } from '../components/mode';
import { categoriesOf, useCatalog, type SignEntry } from '../data/catalog';
import { IMG } from '../data/images';
import { isMastered, useProgress, type SignProgress } from '../lib/progress';

/** First sign in the list the learner has not mastered yet. */
const nextUp = (signs: SignEntry[], store: Record<string, SignProgress>) => signs.find((s) => !isMastered(store[s.id])) ?? signs[0];

/** Learn: the whole vocabulary organised into units (one per category). */
export default function Learn() {
  const catalog = useCatalog();
  const { store, mastered } = useProgress();
  const { mode } = useMode();
  const cats = catalog ? categoriesOf(catalog) : [];
  const resume = catalog?.length ? nextUp(catalog, store) : null;

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>ISL CURRICULUM · {cats.length} UNITS · {catalog?.length ?? '…'} SIGNS</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee text-balance">Everyday Signs, Step by Step</h1>
            </div>
            <TornNote>
              {mode === 'child'
                ? 'Watch the moving guide, copy it in the mirror, and get one gentle tip at a time.'
                : 'Short 5-minute sessions: pick one unit a week and practise its signs together at real moments.'}
            </TornNote>
            <span role="status" className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success font-label text-label-sm">
              <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
              {mastered} of {catalog?.length ?? 0} signs mastered
            </span>
            {resume && (
              <div className="flex flex-wrap gap-gutter-md">
                <Link to={`/practice?sign=${resume.id}`} className={BTN_PRIMARY}>
                  <span className="material-symbols-outlined" aria-hidden="true">play_arrow</span>
                  Continue: {resume.en}
                </Link>
                <Link to="/dictionary" className={BTN_SECONDARY}>
                  Browse all signs
                </Link>
              </div>
            )}
          </div>
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-[320px] h-[320px] md:w-[420px] md:h-[420px] rounded-full overflow-hidden border-4 border-paper-parchment shadow-[0_12px_28px_rgba(37,25,22,0.16)]">
              <img src={IMG[5]} alt="Parent and child signing hello" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      <Bar left="UNITS" right="EACH UNIT IS ONE EVERYDAY TOPIC" />

      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {!catalog && <p className="font-label text-label-lg">Loading units…</p>}
          {cats.map((c, i) => {
            const signs = catalog!.filter((s) => s.category === c);
            const done = signs.filter((s) => isMastered(store[s.id])).length;
            const start = nextUp(signs, store);
            return (
              <Link
                key={c}
                to={`/practice?sign=${start.id}`}
                className={`group flex gap-gutter-md items-center p-gutter-md shadow-[0_8px_18px_rgba(37,25,22,0.1)] hover:-rotate-1 transition-transform duration-surface-enter ease-surface-enter ${i % 2 ? 'bg-paper-ochre' : 'bg-paper-peach'}`}
              >
                <div className={`w-24 h-24 shrink-0 overflow-hidden bg-paper-parchment ${i % 2 ? 'rounded-full' : ''}`}>
                  <SignVisual sign={signs.find((s) => s.lesson) ?? signs[0]} still />
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-label text-label-sm text-light-primary">
                    UNIT {String(i + 1).padStart(2, '0')} · {signs.length} SIGNS
                  </span>
                  <span className="font-headline text-headline-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">{c}</span>
                  <span className="font-body text-body-md text-light-on-surface-variant truncate">{signs.slice(0, 4).map((s) => s.en).join(', ')}…</span>
                  <span className="h-1.5 w-full bg-paper-parchment" aria-label={`${done} of ${signs.length} mastered`}>
                    <span className="block h-full bg-success" style={{ width: `${(100 * done) / signs.length}%` }} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
