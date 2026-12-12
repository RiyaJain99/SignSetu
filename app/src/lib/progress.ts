import { useSyncExternalStore } from 'react';

/** Per-sign practice history, kept in localStorage (stays on the device). */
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
interface Meta {
  /** attempts and passes per local day, "YYYY-MM-DD" */
  days: Record<string, { attempts: number; passes: number }>;
  quizzes: QuizRun[];
  spells: SpellRun[];
}
type Store = Record<string, SignProgress>;

const KEY = 'signsetu.progress.v1';
const META_KEY = 'signsetu.meta.v1';
const RECENT_N = 5;
const listeners = new Set<() => void>();

function readJson<T>(key: string, empty: T): T {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(key) ?? 'null') };
  } catch {
    return empty;
  }
}
let cache: Store = readJson<Store>(KEY, {});
let meta: Meta = readJson<Meta>(META_KEY, { days: {}, quizzes: [], spells: [] });
let snapshot = { store: cache, meta };

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function emit() {
  localStorage.setItem(KEY, JSON.stringify(cache));
  localStorage.setItem(META_KEY, JSON.stringify(meta));
  snapshot = { store: cache, meta };
  listeners.forEach((l) => l());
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

export function resetProgress() {
  cache = {};
  meta = { days: {}, quizzes: [], spells: [] };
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
