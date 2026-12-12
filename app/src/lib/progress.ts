import { useSyncExternalStore } from 'react';

/**
 * Per-sign practice history. Always kept in localStorage so the app works offline; when signed in,
 * each learner's copy is also synced to the cloud (see account.ts), and the two are merged.
 */
export interface SignProgress {
  attempts: number;
  passes: number;
  last: number;
  /** most recent results, newest last (at most RECENT_N), used to spot signs that are slipping */
  recent?: boolean[];
}
/** One finished quiz. */
export interface QuizRun {
  at: number;
  deck: string;
  score: number;
  correct: number;
  total: number;
  bestStreak: number;
}
/** One finished fingerspelling word. */
export interface SpellRun {
  at: number;
  word: string;
  /** letters matched on the first try */
  clean: number;
  /** letters matched in the end (some after a retry) */
  matched: number;
  /** letters skipped */
  skipped: number;
  ms: number;
}
/** One finished sentence in the Sentence Builder. */
export interface SentenceRun {
  at: number;
  english: string;
  gloss: string;
  /** signs in the sentence (fingerspelled words count as one) */
  total: number;
  /** matched on the first try */
  clean: number;
  /** matched in the end */
  matched: number;
  skipped: number;
  ms: number;
}
export interface Meta {
  /** attempts and passes per local day, "YYYY-MM-DD" */
  days: Record<string, { attempts: number; passes: number }>;
  quizzes: QuizRun[];
  spells: SpellRun[];
  sentences?: SentenceRun[];
  /** when progress was last reset; older history from another device is dropped when merging */
  resetAt?: number;
}
export type Store = Record<string, SignProgress>;
export interface ProgressData {
  store: Store;
  meta: Meta;
}

/** guest (signed-out) keys; kept from before accounts existed so old progress is not lost */
const GUEST_KEY = 'signsetu.progress.v1';
const GUEST_META_KEY = 'signsetu.meta.v1';
const RECENT_N = 5;
const listeners = new Set<() => void>();
const emptyMeta = (): Meta => ({ days: {}, quizzes: [], spells: [], sentences: [] });

function readJson<T>(key: string, empty: T): T {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(key) ?? 'null') };
  } catch {
    return empty;
  }
}

/** which learner the progress belongs to: null = guest on this device, else "<uid>/<learnerId>" */
let scope: string | null = null;
let KEY = GUEST_KEY;
let META_KEY = GUEST_META_KEY;
let cache: Store = readJson<Store>(KEY, {});
let meta: Meta = readJson<Meta>(META_KEY, emptyMeta());
let snapshot: { store: Store; meta: Meta; scope: string | null } = { store: cache, meta, scope };
/** called after every local change while a signed-in learner is active (debounced cloud write) */
let sink: ((d: ProgressData) => void) | null = null;

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* storage full or blocked: the in-memory copy (and the cloud, if signed in) still has it */
  }
}
function publish() {
  snapshot = { store: cache, meta, scope };
  listeners.forEach((l) => l());
}
function emit() {
  save();
  publish();
  sink?.({ store: cache, meta });
}

/**
 * Switch whose progress the app shows and records. null = guest. The learner's on-device copy is
 * loaded at once (works offline); the cloud copy is merged in later through mergeRemote.
 */
export function setProgressScope(next: string | null, onChange: ((d: ProgressData) => void) | null = null) {
  sink = onChange;
  if (next === scope) return;
  scope = next;
  KEY = next ? `signsetu.p.${next}.progress` : GUEST_KEY;
  META_KEY = next ? `signsetu.p.${next}.meta` : GUEST_META_KEY;
  cache = readJson<Store>(KEY, {});
  meta = readJson<Meta>(META_KEY, emptyMeta());
  publish();
}

/** Merge the cloud copy into the current learner. Returns the merged data if it has something the cloud lacks. */
export function mergeRemote(remote: Partial<ProgressData> | undefined): ProgressData | null {
  const r = normalize(remote);
  const merged = mergeProgress({ store: cache, meta }, r);
  const changedHere = stable(merged) !== stable({ store: cache, meta });
  if (changedHere) {
    cache = merged.store;
    meta = merged.meta;
    save();
    publish();
  }
  return stable(merged) !== stable(r) ? merged : null;
}

/** The guest (signed-out) progress on this device, for moving it into an account. */
export function guestProgress(): ProgressData {
  return { store: readJson<Store>(GUEST_KEY, {}), meta: readJson<Meta>(GUEST_META_KEY, emptyMeta()) };
}
export const hasProgress = (d: ProgressData) => Object.values(d.store).some((p) => p.attempts > 0) || d.meta.quizzes.length > 0 || (d.meta.spells ?? []).length > 0 || (d.meta.sentences ?? []).length > 0;
export function clearGuestProgress() {
  localStorage.removeItem(GUEST_KEY);
  localStorage.removeItem(GUEST_META_KEY);
  if (scope === null) {
    cache = {};
    meta = emptyMeta();
    publish();
  }
}

export function normalize(d: Partial<ProgressData> | undefined): ProgressData {
  const m = d?.meta;
  return {
    store: d?.store ?? {},
    meta: { days: m?.days ?? {}, quizzes: m?.quizzes ?? [], spells: m?.spells ?? [], sentences: m?.sentences ?? [], ...(m?.resetAt ? { resetAt: m.resetAt } : {}) },
  };
}

/**
 * Combine two copies of one learner's progress (this device and the cloud, or guest and account).
 * Per sign and per day, the copy with more attempts wins; quiz and spelling runs are joined.
 * Merging the same data twice changes nothing.
 */
export function mergeProgress(a0: ProgressData, b0: ProgressData): ProgressData {
  // a reset on one device wins over older history kept on another
  const resetAt = Math.max(a0.meta.resetAt ?? 0, b0.meta.resetAt ?? 0);
  const since = (x: ProgressData): ProgressData =>
    (x.meta.resetAt ?? 0) === resetAt
      ? x
      : {
          store: Object.fromEntries(Object.entries(x.store).filter(([, p]) => p.last > resetAt)),
          meta: { days: {}, quizzes: x.meta.quizzes.filter((q) => q.at > resetAt), spells: (x.meta.spells ?? []).filter((q) => q.at > resetAt), sentences: (x.meta.sentences ?? []).filter((q) => q.at > resetAt) },
        };
  const a = since(a0);
  const b = since(b0);
  const store: Store = { ...a.store };
  for (const [id, p] of Object.entries(b.store)) {
    const q = store[id];
    if (!q || p.attempts > q.attempts || (p.attempts === q.attempts && p.last > q.last)) store[id] = p;
  }
  const days = { ...a.meta.days };
  for (const [k, d] of Object.entries(b.meta.days)) if (!days[k] || d.attempts > days[k].attempts) days[k] = d;
  const join = <T extends { at: number }>(x: T[] = [], y: T[] = [], id: (r: T) => string) => {
    const seen = new Map<string, T>();
    for (const r of [...x, ...y]) seen.set(id(r), r);
    return [...seen.values()].sort((p, q) => p.at - q.at).slice(-50);
  };
  return {
    store,
    meta: {
      days,
      quizzes: join(a.meta.quizzes, b.meta.quizzes, (r) => `${r.at}|${r.deck}`),
      spells: join(a.meta.spells, b.meta.spells, (r) => `${r.at}|${r.word}`),
      sentences: join(a.meta.sentences, b.meta.sentences, (r) => `${r.at}|${r.english}`),
      ...(resetAt ? { resetAt } : {}),
    },
  };
}

/** JSON with sorted keys, so two copies compare equal whatever order the cloud returns fields in */
export function stable(v: unknown): string {
  return JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x,
  );
}

export function recordAttempt(sign: string, passed: boolean) {
  const now = Date.now();
  const p = cache[sign] ?? { attempts: 0, passes: 0, last: 0 };
  const recent = [...(p.recent ?? []), passed].slice(-RECENT_N);
  cache = { ...cache, [sign]: { attempts: p.attempts + 1, passes: p.passes + (passed ? 1 : 0), last: now, recent } };
  const k = dayKey(now);
  const d = meta.days[k] ?? { attempts: 0, passes: 0 };
  meta = { ...meta, days: { ...meta.days, [k]: { attempts: d.attempts + 1, passes: d.passes + (passed ? 1 : 0) } } };
  emit();
}

export function recordQuiz(run: QuizRun) {
  meta = { ...meta, quizzes: [...meta.quizzes, run].slice(-50) };
  emit();
}

export function recordSpell(run: SpellRun) {
  meta = { ...meta, spells: [...(meta.spells ?? []), run].slice(-50) };
  emit();
}

export function recordSentence(run: SentenceRun) {
  meta = { ...meta, sentences: [...(meta.sentences ?? []), run].slice(-50) };
  emit();
}

/** Erase the current learner's progress (on this device, and in the cloud when signed in). */
export function resetProgress() {
  cache = {};
  meta = { ...emptyMeta(), resetAt: Date.now() };
  emit();
}

/** A sign counts as mastered after 3 passing attempts. */
export const isMastered = (p?: SignProgress) => !!p && p.passes >= 3;

/** Share of attempts matched, 0–1. */
export const accuracy = (p: SignProgress) => (p.attempts ? p.passes / p.attempts : 0);

/**
 * Weak sign: tried, and either under 60% matched overall or missed at least twice in the last few tries
 * (so a mastered sign that starts slipping comes back for revision).
 */
export const isWeak = (p?: SignProgress) => {
  if (!p || !p.attempts) return false;
  const recentMisses = (p.recent ?? []).filter((r) => !r).length;
  return accuracy(p) < 0.6 || recentMisses >= 2;
};

/** Days in a row (ending today, or yesterday if nothing yet today) with at least one attempt. */
export function dayStreak(days: Meta['days'], now = Date.now()): number {
  let n = 0;
  const d = new Date(now);
  if (!days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d.getTime())]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function useProgress() {
  const snap = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
  );
  return { store: snap.store, meta: snap.meta, mastered: Object.values(snap.store).filter(isMastered).length };
}
