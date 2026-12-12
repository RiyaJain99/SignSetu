import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BTN_PRIMARY, BTN_SECONDARY, Kicker } from '../components/ui';
import { addLearner, chooseLearner, discardGuest, importGuest, removeLearner, renameLearner, signOut, useAccount, type Learner } from '../lib/account';
import { dayStreak, isMastered, isWeak, useProgress, type ProgressData } from '../lib/progress';

const FIELD =
  'bg-paper-parchment border-2 border-ink-coffee px-gutter-md py-gutter-sm font-body text-body-md text-ink-coffee focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary';

function summarize(d: ProgressData) {
  const tried = Object.values(d.store).filter((p) => p.attempts > 0);
  const attempts = tried.reduce((n, p) => n + p.attempts, 0);
  const passes = tried.reduce((n, p) => n + p.passes, 0);
  const last = Math.max(0, ...tried.map((p) => p.last), ...d.meta.quizzes.map((q) => q.at), ...(d.meta.spells ?? []).map((s) => s.at), ...(d.meta.sentences ?? []).map((s) => s.at));
  return {
    practised: tried.length,
    mastered: tried.filter(isMastered).length,
    weak: tried.filter(isWeak).length,
    accuracy: attempts ? Math.round((100 * passes) / attempts) : null,
    streak: dayStreak(d.meta.days),
    quizzes: d.meta.quizzes.length,
    last,
  };
}

const ago = (t: number) => {
  if (!t) return 'Not practised yet';
  const days = Math.floor((Date.now() - t) / 86_400_000);
  return days <= 0 ? 'Practised today' : days === 1 ? 'Practised yesterday' : `Practised ${days} days ago`;
};

function LearnerCard({ l, active, data, canRemove, i }: { l: Learner; active: boolean; data: ProgressData; canRemove: boolean; i: number }) {
  const nav = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(l.name);
  const [confirm, setConfirm] = useState(false);
  const s = summarize(data);
  const stats = [
    [s.practised, 'PRACTISED'],
    [s.mastered, 'MASTERED'],
    [s.accuracy === null ? '–' : `${s.accuracy}%`, 'ACCURACY'],
    [`${s.streak}d`, 'STREAK'],
  ];
  return (
    <article
      className={`p-gutter-lg flex flex-col gap-gutter-md shadow-[0_8px_18px_rgba(37,25,22,0.1)] ${i % 2 ? 'bg-paper-ochre rotate-[0.5deg]' : 'bg-paper-parchment -rotate-[0.5deg]'} ${active ? 'outline-2 outline-light-primary outline-offset-2' : ''}`}
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        {editing ? (
          <form
            className="flex flex-wrap gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              renameLearner(l.id, name).then(() => setEditing(false));
            }}
          >
            <input className={`${FIELD} w-40`} value={name} onChange={(e) => setName(e.target.value)} aria-label="Learner name" autoFocus />
            <button type="submit" className="font-label text-label-sm underline underline-offset-4">Save</button>
            <button type="button" onClick={() => (setEditing(false), setName(l.name))} className="font-label text-label-sm underline underline-offset-4">Cancel</button>
          </form>
        ) : (
          <div className="flex flex-col">
            <h2 className="font-headline text-headline-md text-ink-coffee">{l.name}</h2>
            <span className="font-body text-body-md text-light-on-surface-variant">{ago(s.last)}</span>
          </div>
        )}
        {active && <span className="shrink-0 px-gutter-sm py-0.5 bg-ink-coffee text-paper-parchment font-label text-label-sm">PRACTISING NOW</span>}
      </div>

      <div className="grid grid-cols-4 gap-gutter-sm">
        {stats.map(([n, label]) => (
          <div key={label} className="flex flex-col">
            <span className="font-display text-headline-md text-ink-coffee">{n}</span>
            <span className="font-label text-label-sm text-light-primary">{label}</span>
          </div>
        ))}
      </div>
      {s.weak > 0 && (
        <p className="font-body text-body-md text-warning">
          {s.weak} sign{s.weak === 1 ? '' : 's'} to revise
        </p>
      )}

      <div className="flex flex-wrap gap-gutter-sm">
        {!active && (
          <button type="button" className={BTN_PRIMARY} onClick={() => chooseLearner(l.id)}>
            <span className="font-label text-label-lg">Practise as {l.name}</span>
          </button>
        )}
        <button type="button" className={BTN_SECONDARY} onClick={() => (chooseLearner(l.id), nav('/progress'))}>
          <span className="material-symbols-outlined" aria-hidden="true">insights</span>
          <span className="font-label text-label-lg">Full progress</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-gutter-md">
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-ink-coffee">
            Rename
          </button>
        )}
        {canRemove && (
          <button
            type="button"
            onClick={() => (confirm ? removeLearner(l.id) : setConfirm(true))}
            onBlur={() => setConfirm(false)}
            className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-light-error"
          >
            {confirm ? `Tap again to delete ${l.name} and their progress` : 'Remove'}
          </button>
        )}
      </div>
    </article>
  );
}

/** Family page: every learner on the account with their progress at a glance (the parent's overview). */
export default function Family() {
  const account = useAccount();
  const local = useProgress();
  const [newName, setNewName] = useState('');
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);

  if (account.status === 'signedOut' || account.status === 'off') return <Navigate to="/login" state={{ from: '/family' }} replace />;

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    await addLearner(newName).finally(() => setBusy(false));
    setNewName('');
  };
  const g = account.guestPending ? summarize(account.guestPending) : null;
  const importTo = target || account.activeId || account.learners[0]?.id || '';

  return (
    <>
      <section className="bg-paper-peach px-gutter-lg md:px-page-margin py-section">
        <div className="max-w-7xl mx-auto flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-end justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <Kicker>FAMILY · {account.user?.email || account.user?.name}</Kicker>
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-ink-coffee">Who Is Practising?</h1>
              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
                Each learner has their own progress, saved online. Pick who is practising now, or open a child's full progress to see what to revise together.
              </p>
            </div>
            <button type="button" className={BTN_SECONDARY} onClick={() => signOut()}>
              <span className="material-symbols-outlined" aria-hidden="true">logout</span>
              <span className="font-label text-label-lg">Sign out</span>
            </button>
          </div>

          {g && account.learners.length > 0 && (
            <div role="region" aria-label="Practice from before you signed in" className="torn-strip bg-paper-parchment p-gutter-lg flex flex-col gap-gutter-md max-w-3xl">
              <p className="font-body text-body-lg text-ink-coffee">
                This device has practice from before you signed in: {g.practised} sign{g.practised === 1 ? '' : 's'}
                {g.quizzes ? `, ${g.quizzes} quiz${g.quizzes === 1 ? '' : 'zes'}` : ''}. Whose is it?
              </p>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <select className={FIELD} value={importTo} onChange={(e) => setTarget(e.target.value)} aria-label="Learner to add it to">
                  {account.learners.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
                <button type="button" className={BTN_PRIMARY} disabled={busy} onClick={() => (setBusy(true), importGuest(importTo).finally(() => setBusy(false)))}>
                  <span className="font-label text-label-lg">Add to their progress</span>
                </button>
                <button type="button" onClick={discardGuest} className="font-label text-label-sm text-light-on-surface-variant underline underline-offset-4 hover:text-light-error">
                  Discard it
                </button>
              </div>
            </div>
          )}

          {!account.learnersReady ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Loading your family…</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-xl">
              {account.learners.map((l, i) => (
                <LearnerCard
                  key={l.id}
                  l={l}
                  i={i}
                  active={l.id === account.activeId}
                  data={l.id === account.activeId ? local : l.progress}
                  canRemove={account.learners.length > 1}
                />
              ))}
              <form onSubmit={add} className="border-2 border-dashed border-ink-coffee/40 p-gutter-lg flex flex-col justify-center gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-primary">ADD A LEARNER · ONE PER CHILD OR PARENT</span>
                  <input className={FIELD} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Aarav" maxLength={30} aria-label="New learner's name" />
                </label>
                <button type="submit" className={`${BTN_PRIMARY} self-start`} disabled={busy || !newName.trim()}>
                  <span className="material-symbols-outlined" aria-hidden="true">person_add</span>
                  <span className="font-label text-label-lg">Add learner</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

    </>
  );
}
