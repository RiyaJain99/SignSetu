import { useSyncExternalStore } from 'react';

/** Per-sign practice history, kept in localStorage (stays on the device). */
export interface SignProgress {
  attempts: number;
  passes: number;
  last: number;
}
type Store = Record<string, SignProgress>;
const KEY = 'signsetu.progress.v1';
const listeners = new Set<() => void>();

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}
let cache = read();

export function recordAttempt(sign: string, passed: boolean) {
  const p = cache[sign] ?? { attempts: 0, passes: 0, last: 0 };
  cache = { ...cache, [sign]: { attempts: p.attempts + 1, passes: p.passes + (passed ? 1 : 0), last: Date.now() } };
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}

/** A sign counts as mastered after 3 passing attempts. */
export const isMastered = (p?: SignProgress) => !!p && p.passes >= 3;

export function useProgress() {
  const store = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => cache,
  );
  return { store, mastered: Object.values(store).filter(isMastered).length };
}
