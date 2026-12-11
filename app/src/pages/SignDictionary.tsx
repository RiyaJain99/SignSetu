import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, CHIP, Kicker } from '../components/ui';
import { categoriesOf, useCatalog, type SignEntry } from '../data/catalog';
import { useProgress, isMastered } from '../lib/progress';

/** Every sign the app knows, searchable, with a moving guide preview. */
export default function SignDictionary() {
  const catalog = useCatalog();
  const navigate = useNavigate();
  const { store } = useProgress();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [picked, setPicked] = useState<SignEntry | null>(null);
  const cats = useMemo(() => (catalog ? ['All', ...categoriesOf(catalog)] : ['All']), [catalog]);
  const shown = useMemo(
    () => (catalog ?? []).filter((s) => (cat === 'All' || s.category === cat) && (!q.trim() || s.en.toLowerCase().includes(q.trim().toLowerCase()))),
    [catalog, cat, q],
  );
  const preview = picked ?? shown[0] ?? null;

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>ISL WORD BOOK · {catalog?.length ?? '…'} SIGNS</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">Look Up Any Sign</h1>
              <p className="font-body text-body-lg text-ink-coffee max-w-prose">Search by everyday word or pick a category. Every sign has a moving guide and a live mirror check.</p>
            </div>
            <label className="w-full max-w-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-ink-coffee">SEARCH ISL WORD</span>
              <span className="flex items-center gap-gutter-sm border-b-2 border-ink-coffee pb-gutter-xs">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">search</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try Mother, Water, Thank you…" className="w-full bg-transparent border-0 p-0 font-body text-body-md text-ink-coffee placeholder:text-light-on-surface-variant focus:outline-none" />
              </span>
            </label>
            <div className="flex flex-wrap gap-gutter-sm max-h-32 overflow-y-auto">
              {cats.map((c) => (
                <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={CHIP(cat === c)}>
                  {c}
                  {c === 'All' && catalog ? ` (${catalog.length})` : ''}
                </button>
              ))}
            </div>
          </div>

          {preview && (
            <div className="lg:col-span-5 bg-paper-parchment p-gutter-md rotate-2 shadow-[0_12px_28px_rgba(37,25,22,0.18)] flex flex-col gap-gutter-md">
              <div className="aspect-square overflow-hidden bg-paper-ochre">
                <SignVisual sign={preview} preferGuide />
              </div>
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <span className="font-headline text-headline-md text-ink-coffee">{preview.en}</span>
                <span className="font-label text-label-sm text-light-primary uppercase">{preview.category}</span>
              </div>
              {preview.lesson && <p className="font-body text-body-md text-ink-coffee">{preview.lesson.note}</p>}
              <Link to={`/practice?sign=${preview.id}`} className={BTN_PRIMARY}>
                Practice in Mirror
              </Link>
            </div>
          )}
        </div>
      </section>

      <Bar left={`SHOWING ${shown.length} ISL SIGN${shown.length === 1 ? '' : 'S'}`} right="SELECT ANY ENTRY TO PREVIEW" />

      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-lg">
          {!catalog && <p className="font-label text-label-lg">Loading signs…</p>}
          {shown.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => (picked?.id === s.id ? navigate(`/practice?sign=${s.id}`) : (setPicked(s), window.scrollTo({ top: 0, behavior: 'smooth' })))}
              className="group text-left flex flex-col gap-gutter-sm bg-paper-peach p-gutter-sm hover:-rotate-1 transition-transform duration-surface-enter ease-surface-enter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <div className="aspect-square overflow-hidden bg-paper-ochre">
                <SignVisual sign={s} still />
              </div>
              <div className="flex items-baseline justify-between gap-gutter-xs">
                <span className="font-title text-title-md text-ink-coffee group-hover:underline decoration-accent decoration-2 underline-offset-4">{s.en}</span>
                {isMastered(store[s.id]) && (
                  <span className="material-symbols-outlined text-success" aria-label="mastered">
                    check_circle
                  </span>
                )}
              </div>
              <span className="font-label text-label-sm text-light-primary uppercase">{s.category}</span>
            </button>
          ))}
          {catalog && !shown.length && <p className="font-body text-body-md">No signs match “{q}”.</p>}
        </div>
      </section>
    </>
  );
}
