import { describe, expect, it } from 'vitest';
import { mergeProgress, normalize, stable, type ProgressData } from './progress';

const d = (over: Partial<ProgressData['meta']> = {}, store: ProgressData['store'] = {}): ProgressData => ({
  store,
  meta: { days: {}, quizzes: [], spells: [], sentences: [], ...over },
});

describe('mergeProgress', () => {
  it('keeps the copy with more attempts per sign and per day', () => {
    const a = d({ days: { '2026-12-12': { attempts: 3, passes: 2 } } }, { hello: { attempts: 3, passes: 2, last: 5 }, a: { attempts: 1, passes: 1, last: 1 } });
    const b = d({ days: { '2026-12-12': { attempts: 5, passes: 3 }, '2026-12-11': { attempts: 1, passes: 0 } } }, { hello: { attempts: 5, passes: 3, last: 9 } });
    const m = mergeProgress(a, b);
    expect(m.store.hello.attempts).toBe(5);
    expect(m.store.a.attempts).toBe(1);
    expect(m.meta.days['2026-12-12'].attempts).toBe(5);
    expect(Object.keys(m.meta.days)).toHaveLength(2);
  });

  it('joins quiz and spelling runs without duplicates', () => {
    const q = (at: number) => ({ at, deck: 'all', score: 1, correct: 1, total: 1, bestStreak: 1 });
    const a = d({ quizzes: [q(1), q(2)] });
    const b = d({ quizzes: [q(2), q(3)], spells: [{ at: 4, word: 'RIYA', clean: 4, matched: 4, skipped: 0, ms: 1 }] });
    const m = mergeProgress(a, b);
    expect(m.meta.quizzes.map((x) => x.at)).toEqual([1, 2, 3]);
    expect(m.meta.spells).toHaveLength(1);
  });

  it('is idempotent and order-insensitive for comparison', () => {
    const a = d({}, { x: { attempts: 2, passes: 1, last: 3 } });
    const b = d({}, { y: { attempts: 1, passes: 0, last: 4 } });
    const m = mergeProgress(a, b);
    expect(stable(mergeProgress(m, b))).toBe(stable(m));
    expect(stable(mergeProgress(b, a))).toBe(stable(m));
  });

  it('a reset on one device drops older history from the other', () => {
    const old = d({ days: { '2026-12-11': { attempts: 4, passes: 2 } } }, { hello: { attempts: 4, passes: 2, last: 100 } });
    const reset = d({ resetAt: 200 });
    const m = mergeProgress(old, reset);
    expect(m.store).toEqual({});
    expect(m.meta.days).toEqual({});
    // practice after the reset is kept
    const later = d({}, { hello: { attempts: 5, passes: 3, last: 300 } });
    expect(mergeProgress(reset, later).store.hello.attempts).toBe(5);
  });

  it('normalizes a missing cloud copy to empty progress', () => {
    expect(normalize(undefined)).toEqual(d());
  });
});

describe('sentence runs', () => {
  it('are joined when merging two devices', () => {
    const run = (at: number) => ({ at, english: 'Is the tea hot?', gloss: 'TEA HOT', total: 2, clean: 2, matched: 2, skipped: 0, ms: 1 });
    const m = mergeProgress(d({ sentences: [run(1)] }), d({ sentences: [run(1), run(2)] }));
    expect(m.meta.sentences).toHaveLength(2);
  });
});
