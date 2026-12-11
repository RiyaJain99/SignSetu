import { Link } from 'react-router-dom';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, Kicker, TornNote } from '../components/ui';
import { useCatalog } from '../data/catalog';
import { isMastered, useProgress } from '../lib/progress';

/** Progress: real practice history from this device, and which signs to revise. */
export default function Progress() {
  const catalog = useCatalog() ?? [];
  const { store, mastered } = useProgress();
  const byId = new Map(catalog.map((s) => [s.id, s]));
  const practised = Object.entries(store).filter(([id]) => byId.has(id));
  const attempts = practised.reduce((n, [, p]) => n + p.attempts, 0);
  const passes = practised.reduce((n, [, p]) => n + p.passes, 0);
  // revise: tried but not mastered, weakest pass rate first, then least recently practised
  const revise = practised
    .filter(([, p]) => !isMastered(p))
    .sort(([, a], [, b]) => a.passes / a.attempts - b.passes / b.attempts || a.last - b.last)
    .slice(0, 8);
  const stamps = practised.filter(([, p]) => isMastered(p)).sort(([, a], [, b]) => b.last - a.last);

  const stats = [
    { n: practised.length, label: 'SIGNS PRACTISED' },
    { n: mastered, label: 'SIGNS MASTERED' },
    { n: attempts, label: 'ATTEMPTS' },
    { n: attempts ? `${Math.round((100 * passes) / attempts)}%` : '–', label: 'MATCHED' },
  ];

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <Kicker>YOUR PROGRESS · SAVED ON THIS DEVICE</Kicker>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">
              {mastered ? `${mastered} Sign${mastered === 1 ? '' : 's'} Mastered Together` : 'Your First Sign Awaits'}
            </h1>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {stats.map((s, i) => (
              <div key={s.label} className={`p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${i % 2 ? 'bg-paper-ochre rotate-1' : 'bg-paper-parchment -rotate-1'}`}>
                <div className="font-display text-display-md text-ink-coffee">{s.n}</div>
                <div className="font-label text-label-sm text-light-primary">{s.label}</div>
              </div>
            ))}
          </div>
          {!practised.length && (
            <div className="flex flex-col items-start gap-gutter-md">
              <TornNote>A sign counts as mastered after three matched attempts in the mirror.</TornNote>
              <Link to="/learn" className={BTN_PRIMARY}>
                Start learning
              </Link>
            </div>
          )}
        </div>
      </section>

      <Bar left="REVISE NEXT" right="SIGNS THAT NEED ANOTHER TRY" />

      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          {revise.length ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              {revise.map(([id, p]) => (
                <Link key={id} to={`/practice?sign=${id}`} className="group flex flex-col gap-gutter-sm bg-paper-peach p-gutter-sm hover:-rotate-1 transition-transform duration-surface-enter">
                  <div className="aspect-square overflow-hidden bg-paper-ochre">
                    <SignVisual sign={byId.get(id)!} still />
                  </div>
                  <span className="font-title text-title-md text-ink-coffee group-hover:underline decoration-accent underline-offset-4">{byId.get(id)!.en}</span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {p.passes} of {p.attempts} matched
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="font-body text-body-lg text-light-on-surface-variant">Nothing to revise yet.</p>
          )}

          <div className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-ink-coffee">Earned Sign Stamps</h2>
            {stamps.length ? (
              <div className="flex flex-wrap gap-gutter-md">
                {stamps.map(([id, p]) => (
                  <Link key={id} to={`/practice?sign=${id}`} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-success text-on-success font-label text-label-sm">
                    <span className="material-symbols-outlined" aria-hidden="true">check_circle</span>
                    {byId.get(id)!.en} · {new Date(p.last).toLocaleDateString(undefined, { weekday: 'short' })}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">Match a sign three times to earn its stamp.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
