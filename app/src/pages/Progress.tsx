import { useState } from 'react';
import { Link } from 'react-router-dom';
import SignVisual from '../components/SignVisual';
import { Bar, BTN_PRIMARY, BTN_SECONDARY, CHIP, Kicker, TornNote } from '../components/ui';
import { categoriesOf, useCatalog } from '../data/catalog';
import { chooseLearner, useAccount } from '../lib/account';
import { badges } from '../lib/badges';
import { accuracy, dayKey, dayStreak, isMastered, isWeak, resetProgress, useProgress, type SignProgress } from '../lib/progress';

const pct = (x: number) => `${Math.round(100 * x)}%`;
const status = (p: SignProgress) => (isWeak(p) ? 'Revise' : isMastered(p) ? 'Mastered' : 'Learning');
const STATUS_TONE: Record<string, string> = { Revise: 'bg-warning text-on-warning', Mastered: 'bg-success text-on-success', Learning: 'bg-paper-ochre text-ink-coffee' };

/** Progress dashboard: practice history from this device, accuracy per sign and unit, badges, and weak signs to revise. */
export default function Progress() {
  const catalog = useCatalog() ?? [];
  const { store, meta, mastered } = useProgress();
  const account = useAccount();
  const learner = account.learners.find((l) => l.id === account.activeId);
  const [unit, setUnit] = useState('All');
  const [sort, setSort] = useState<'weakest' | 'recent' | 'name'>('weakest');
  const [confirmReset, setConfirmReset] = useState(false);
  const byId = new Map(catalog.map((s) => [s.id, s]));
  const practised = Object.entries(store).filter(([id, p]) => byId.has(id) && p.attempts > 0);
  const attempts = practised.reduce((n, [, p]) => n + p.attempts, 0);
  const passes = practised.reduce((n, [, p]) => n + p.passes, 0);
  const streak = dayStreak(meta.days);
  const weak = practised.filter(([, p]) => isWeak(p)).sort(([, a], [, b]) => accuracy(a) - accuracy(b) || a.last - b.last);
  const allBadges = catalog.length ? badges({ store, meta, catalog }) : [];
  const earnedCount = allBadges.filter((b) => b.earned).length;
  const spells = meta.spells ?? [];
  const spellClean = spells.filter((r) => r.clean === r.word.replace(/ /g, '').length).length;
  const sentences = meta.sentences ?? [];
  const sentenceClean = sentences.filter((r) => r.total > 0 && r.clean === r.total).length;

  const stats = [
    { n: practised.length, label: 'SIGNS PRACTISED' },
    { n: mastered, label: 'SIGNS MASTERED' },
    { n: attempts ? pct(passes / attempts) : '–', label: 'ACCURACY' },
    { n: `${streak} day${streak === 1 ? '' : 's'}`, label: 'PRACTICE STREAK' },
  ];

  // last 14 days of attempts
  const days = Array.from({ length: 14 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - k));
    const v = meta.days[dayKey(d.getTime())] ?? { attempts: 0, passes: 0 };
    return { label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), date: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), ...v };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.attempts));

  // accuracy per unit (only units with at least one checkable sign)
  const units = categoriesOf(catalog)
    .map((c) => {
      const signs = catalog.filter((s) => s.category === c);
      const tried = signs.map((s) => store[s.id]).filter((p): p is SignProgress => !!p?.attempts);
      const a = tried.reduce((n, p) => n + p.attempts, 0);
      const ok = tried.reduce((n, p) => n + p.passes, 0);
      return { name: c, total: signs.length, tried: tried.length, mastered: tried.filter(isMastered).length, acc: a ? ok / a : null };
    })
    .filter((u) => u.tried > 0);

  const rows = practised
    .filter(([id]) => unit === 'All' || byId.get(id)!.category === unit)
    .sort(([ia, a], [ib, b]) =>
      sort === 'weakest' ? accuracy(a) - accuracy(b) || b.attempts - a.attempts : sort === 'recent' ? b.last - a.last : byId.get(ia)!.en.localeCompare(byId.get(ib)!.en),
    );

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm">
            <Kicker>{learner ? `${learner.name.toUpperCase()}'S PROGRESS · SYNCED TO YOUR ACCOUNT` : 'YOUR PROGRESS · SAVED ON THIS DEVICE'}</Kicker>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">
              {mastered ? `${mastered} Sign${mastered === 1 ? '' : 's'} Mastered Together` : 'Your First Sign Awaits'}
            </h1>
            {account.learners.length > 1 && (
              <div role="group" aria-label="Show progress for" className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">SHOW PROGRESS FOR</span>
                {account.learners.map((l) => (
                  <button key={l.id} type="button" aria-pressed={l.id === account.activeId} onClick={() => chooseLearner(l.id)} className={CHIP(l.id === account.activeId)}>
                    {l.name}
                  </button>
                ))}
                <Link to="/family" className="font-label text-label-sm text-ink-coffee underline underline-offset-4">All learners</Link>
              </div>
            )}
            {account.status === 'signedOut' && (
              <p className="font-body text-body-md text-light-on-surface-variant">
                <Link to="/login" state={{ from: '/progress' }} className="underline underline-offset-4 text-ink-coffee">Sign in</Link> to keep this progress safe and see it on other devices.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {stats.map((s, i) => (
              <div key={s.label} className={`p-gutter-lg shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${i % 2 ? 'bg-paper-ochre rotate-1' : 'bg-paper-parchment -rotate-1'}`}>
                <div className="font-display text-display-md text-ink-coffee">{s.n}</div>
                <div className="font-label text-label-sm text-light-primary">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-gutter-md">
            {weak.length > 0 && (
              <Link to="/quiz?deck=weak" className={BTN_PRIMARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">replay</span>
                Revise {weak.length} Weak Sign{weak.length === 1 ? '' : 's'}
              </Link>
            )}
            <Link to="/quiz" className={weak.length ? BTN_SECONDARY : BTN_PRIMARY}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">quiz</span>
              Take a Quiz
            </Link>
            {!practised.length && (
              <Link to="/learn" className={BTN_SECONDARY}>
                Start Learning
              </Link>
            )}
          </div>
          {!practised.length && <TornNote>Every sign you check in the Practice Studio or a quiz is saved here. A sign counts as mastered after three matched attempts.</TornNote>}
        </div>
      </section>

      <Bar left="LAST 14 DAYS" right={`${days.reduce((n, d) => n + d.attempts, 0)} ATTEMPTS`} />
      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink-coffee">Daily Practice</h2>
            <div className="flex items-end gap-1.5 h-48" role="img" aria-label="Attempts per day for the last 14 days, matched part in green">
              {days.map((d, k) => (
                <div key={k} className="flex-1 h-full flex flex-col items-center justify-end gap-1" title={`${d.date}: ${d.passes} of ${d.attempts} matched`}>
                  <span className="font-label text-[10px] text-light-on-surface-variant">{d.attempts || ''}</span>
                  <div className="w-full flex flex-col justify-end bg-paper-ochre/60" style={{ height: `${(100 * d.attempts) / maxDay}%`, minHeight: d.attempts ? 4 : 0 }}>
                    <div className="w-full bg-accent/70" style={{ flex: d.attempts - d.passes }} />
                    <div className="w-full bg-success" style={{ flex: d.passes }} />
                  </div>
                  <span className={`font-label text-[11px] ${k === 13 ? 'text-ink-coffee' : 'text-light-on-surface-variant'}`}>{d.label}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-gutter-md font-label text-label-sm text-light-on-surface-variant">
              <span className="inline-flex items-center gap-gutter-xs"><span className="w-3 h-3 bg-success inline-block" />MATCHED</span>
              <span className="inline-flex items-center gap-gutter-xs"><span className="w-3 h-3 bg-accent/70 inline-block" />NOT YET</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink-coffee">Accuracy by Unit</h2>
            {units.length ? (
              <ul className="flex flex-col gap-gutter-md">
                {units.map((u) => (
                  <li key={u.name} className="flex flex-col gap-1">
                    <div className="flex justify-between font-label text-label-sm text-ink-coffee">
                      <span>{u.name.toUpperCase()}</span>
                      <span>{u.acc === null ? '–' : pct(u.acc)} · {u.tried}/{u.total} tried</span>
                    </div>
                    <div className="h-3 bg-paper-ochre">
                      <div className={`h-full ${u.acc !== null && u.acc >= 0.6 ? 'bg-success' : 'bg-warning'}`} style={{ width: pct(u.acc ?? 0) }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">Practise a few signs to see how each unit is going.</p>
            )}
          </div>
        </div>
      </section>

      <Bar left="REVISE NEXT" right="UNDER 60% MATCHED, OR MISSED TWICE RECENTLY" light />
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          {weak.length ? (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
                {weak.slice(0, 8).map(([id, p]) => (
                  <Link key={id} to={`/practice?sign=${id}`} className="group flex flex-col gap-gutter-sm bg-paper-parchment p-gutter-sm hover:-rotate-1 transition-transform duration-surface-enter">
                    <div className="aspect-square overflow-hidden bg-paper-ochre">
                      <SignVisual sign={byId.get(id)!} still />
                    </div>
                    <span className="font-title text-title-md text-ink-coffee group-hover:underline decoration-accent underline-offset-4">{byId.get(id)!.en}</span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {p.passes} of {p.attempts} matched · {pct(accuracy(p))}
                    </span>
                  </Link>
                ))}
              </div>
              <Link to="/quiz?deck=weak" className={`${BTN_PRIMARY} self-start`}>
                Start a Revision Quiz
              </Link>
            </>
          ) : (
            <p className="font-body text-body-lg text-light-on-surface-variant">{practised.length ? 'No weak signs right now. Well done!' : 'Nothing to revise yet.'}</p>
          )}
        </div>
      </section>

      <Bar left="FINGERSPELLING" right={`${spells.length} WORD${spells.length === 1 ? '' : 'S'} SPELLED`} />
      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink-coffee">Words You Spelled</h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              {spells.length
                ? `${spellClean} of ${spells.length} spelled with every letter right first time. Each letter also counts towards the Alphabet unit above.`
                : 'Spell a word or your name letter by letter. Each letter counts towards the Alphabet unit.'}
            </p>
            <Link to="/spell" className={spells.length ? BTN_SECONDARY : BTN_PRIMARY}>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">sign_language</span>
              {spells.length ? 'Spell Another Word' : 'Try Fingerspelling'}
            </Link>
          </div>
          {spells.length > 0 && (
            <ul className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
              {[...spells].reverse().slice(0, 8).map((r) => {
                const n = r.word.replace(/ /g, '').length;
                return (
                  <li key={r.at} className="flex items-center justify-between gap-gutter-md bg-paper-peach p-gutter-sm">
                    <span className="font-title text-title-md text-ink-coffee tracking-[0.15em]">{r.word}</span>
                    <span className={`font-label text-label-sm ${r.clean === n ? 'text-success' : 'text-light-on-surface-variant'}`}>
                      {r.matched}/{n} · {Math.round(r.ms / 1000)} s · {new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <Bar left="SENTENCES" right={`${sentences.length} SENTENCE${sentences.length === 1 ? '' : 'S'} SIGNED`} />
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col items-start gap-gutter-md">
            <h2 className="font-headline text-headline-md text-ink-coffee">Sentences You Signed</h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              {sentences.length
                ? `${sentenceClean} of ${sentences.length} signed with every sign right first time. Each sign also counts towards its unit above.`
                : 'Put signs together in ISL order. Each sign in a sentence also counts towards its unit.'}
            </p>
            <div className="flex flex-wrap gap-gutter-sm">
              <Link to="/sentences" className={sentences.length ? BTN_SECONDARY : BTN_PRIMARY}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">edit_note</span>
                {sentences.length ? 'Sign Another Sentence' : 'Try the Sentence Builder'}
              </Link>
              <Link to="/grammar" className={BTN_SECONDARY}>
                Grammar Lessons
              </Link>
            </div>
          </div>
          {sentences.length > 0 && (
            <ul className="lg:col-span-7 flex flex-col gap-gutter-sm">
              {[...sentences].reverse().slice(0, 8).map((r) => (
                <li key={r.at} className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-xs bg-paper-parchment p-gutter-sm">
                  <span className="flex flex-col">
                    <span className="font-body text-body-md text-ink-coffee">{r.english}</span>
                    <span className="font-label text-label-sm text-light-primary">{r.gloss}</span>
                  </span>
                  <span className={`font-label text-label-sm ${r.total && r.clean === r.total ? 'text-success' : 'text-light-on-surface-variant'}`}>
                    {r.matched}/{r.total} · {Math.round(r.ms / 1000)} s · {new Date(r.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Bar left="BADGES" right={`${earnedCount} OF ${allBadges.length} EARNED`} />
      <section className="bg-paper-parchment px-gutter-lg md:px-page-margin py-section">
        <ul className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-gutter-lg">
          {allBadges.map((b, k) => (
            <li
              key={b.id}
              className={`flex flex-col items-center text-center gap-gutter-xs p-gutter-md ${k % 2 ? 'rotate-1' : '-rotate-1'} ${b.earned ? 'bg-paper-ochre shadow-[0_8px_18px_rgba(37,25,22,0.12)]' : 'bg-paper-peach/60 opacity-70'}`}
            >
              <span className={`material-symbols-outlined text-[40px] ${b.earned ? 'text-light-primary' : 'text-light-outline'}`} aria-hidden="true">
                {b.earned ? b.icon : 'lock'}
              </span>
              <span className="font-title text-title-md text-ink-coffee">{b.title}</span>
              <span className="font-body text-body-md text-light-on-surface-variant">{b.how}</span>
              {!b.earned && (
                <div className="w-full h-1.5 bg-paper-ochre mt-1" aria-label={`${pct(b.progress)} of the way`}>
                  <div className="h-full bg-accent" style={{ width: pct(b.progress) }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Bar left="EVERY SIGN YOU HAVE TRIED" right={`${practised.length} SIGNS`} light />
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap gap-gutter-sm">
              {['All', ...units.map((u) => u.name)].map((u) => (
                <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className={CHIP(unit === u)}>
                  {u.toUpperCase()}
                </button>
              ))}
            </div>
            <label className="font-label text-label-sm text-ink-coffee inline-flex items-center gap-gutter-sm">
              SORT
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-paper-parchment border-2 border-ink-coffee px-gutter-sm py-gutter-xs font-label">
                <option value="weakest">Weakest first</option>
                <option value="recent">Most recent</option>
                <option value="name">A to Z</option>
              </select>
            </label>
          </div>
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="font-label text-label-sm text-light-primary border-b-2 border-ink-coffee">
                    <th className="py-gutter-xs pr-gutter-md">SIGN</th>
                    <th className="py-gutter-xs pr-gutter-md hidden md:table-cell">UNIT</th>
                    <th className="py-gutter-xs pr-gutter-md">ACCURACY</th>
                    <th className="py-gutter-xs pr-gutter-md hidden sm:table-cell">LAST 5</th>
                    <th className="py-gutter-xs pr-gutter-md">STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([id, p]) => {
                    const s = byId.get(id)!;
                    const st = status(p);
                    return (
                      <tr key={id} className="border-b border-ink-coffee/15 font-body text-body-md text-ink-coffee">
                        <td className="py-gutter-sm pr-gutter-md">
                          <Link to={`/practice?sign=${id}`} className="font-title text-title-md hover:underline decoration-accent underline-offset-4">
                            {s.en}
                          </Link>
                        </td>
                        <td className="py-gutter-sm pr-gutter-md hidden md:table-cell text-light-on-surface-variant">{s.category}</td>
                        <td className="py-gutter-sm pr-gutter-md">
                          <div className="flex items-center gap-gutter-sm">
                            <div className="w-20 h-2 bg-paper-ochre">
                              <div className={`h-full ${accuracy(p) >= 0.6 ? 'bg-success' : 'bg-warning'}`} style={{ width: pct(accuracy(p)) }} />
                            </div>
                            <span className="font-label text-label-sm">
                              {pct(accuracy(p))} <span className="text-light-on-surface-variant">({p.passes}/{p.attempts})</span>
                            </span>
                          </div>
                        </td>
                        <td className="py-gutter-sm pr-gutter-md hidden sm:table-cell">
                          <span className="inline-flex gap-1" aria-label={`last results: ${(p.recent ?? []).map((r) => (r ? 'matched' : 'missed')).join(', ') || 'none'}`}>
                            {(p.recent ?? []).map((r, k) => (
                              <span key={k} className={`w-3 h-3 rounded-full ${r ? 'bg-success' : 'bg-accent/70'}`} />
                            ))}
                          </span>
                        </td>
                        <td className="py-gutter-sm pr-gutter-md">
                          <span className={`px-gutter-sm py-0.5 font-label text-label-sm ${STATUS_TONE[st]}`}>{st.toUpperCase()}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">No signs tried yet.</p>
          )}
          {practised.length > 0 && (
            <button
              type="button"
              onClick={() => (confirmReset ? (resetProgress(), setConfirmReset(false)) : setConfirmReset(true))}
              onBlur={() => setConfirmReset(false)}
              className="self-start font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-light-error"
            >
              {confirmReset ? learner ? `Tap again to erase all of ${learner.name}'s progress` : 'Tap again to erase all progress on this device' : 'Reset progress'}
            </button>
          )}
        </div>
      </section>
    </>
  );
}
