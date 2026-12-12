import type { GlossResult } from '../data/gloss';
import { spellable, type TokenMark, type TokenPlan } from '../lib/glossPlan';

const PLAN_LABEL: Record<TokenPlan, string> = { sign: 'SIGN', spell: 'FINGERSPELL', skip: 'NO SIGN YET' };

/** A sentence as gloss cards, in ISL order, with clause breaks. */
export default function GlossTiles({
  result,
  plans,
  marks,
  active,
  onToggle,
  size = 'md',
}: {
  result: GlossResult;
  plans?: TokenPlan[];
  marks?: TokenMark[];
  active?: number;
  /** let the learner switch a word without a sign between fingerspelling and skipping */
  onToggle?: (i: number) => void;
  size?: 'sm' | 'md';
}) {
  // index of each clause's first token in the flat token list
  const offsets = result.clauses.map((_, ci) => result.clauses.slice(0, ci).reduce((n, c) => n + c.tokens.length, 0));
  return (
    <ol className="flex flex-wrap items-stretch gap-gutter-sm" aria-label="Sentence in ISL order">
      {result.clauses.map((c, ci) => (
        <li key={ci} className="contents">
          {ci > 0 && <span aria-hidden="true" className="self-center font-display text-headline-md text-ink-coffee/40 px-gutter-xs">·</span>}
          {c.tokens.map((t, ti) => {
            const i = offsets[ci] + ti;
            const plan = plans?.[i];
            const m = marks?.[i];
            const on = active === i;
            const tone =
              m === 'clean'
                ? 'bg-success text-on-success border-success'
                : m === 'retry'
                  ? 'bg-warning text-on-warning border-warning'
                  : m === 'skipped' || plan === 'skip'
                    ? 'bg-paper-ochre text-light-on-surface-variant border-ink-coffee/30 border-dashed'
                    : on
                      ? 'bg-paper-parchment text-ink-coffee border-accent'
                      : 'bg-paper-parchment text-ink-coffee border-ink-coffee/40';
            const canToggle = !!onToggle && plan !== 'sign' && spellable(t);
            const body = (
              <>
                <span className={`font-headline ${size === 'sm' ? 'text-title-md' : 'text-headline-md'} leading-tight break-all`}>{t.gloss}</span>
                {plan && (
                  <span className="font-label text-[11px] tracking-wider opacity-80">
                    {PLAN_LABEL[plan]}
                    {t.approx && plan === 'sign' ? ' ≈' : ''}
                    {canToggle ? ' ⇄' : ''}
                  </span>
                )}
                {!plan && size === 'md' && <span className="font-label text-[11px] tracking-wider opacity-70">{t.from}</span>}
              </>
            );
            const cls = `flex flex-col items-start justify-between gap-gutter-xs min-w-[72px] px-gutter-md py-gutter-sm border-2 transition-all duration-state-change ${tone} ${on ? '-translate-y-1.5 shadow-[0_8px_18px_rgba(37,25,22,0.18)]' : ''}`;
            return canToggle ? (
              <button key={i} type="button" onClick={() => onToggle!(i)} title={plan === 'spell' ? 'Tap to skip this word' : 'Tap to fingerspell this word'} className={`${cls} text-left hover:-rotate-1`}>
                {body}
              </button>
            ) : (
              <span key={i} aria-current={on ? 'step' : undefined} className={cls} title={t.approx}>
                {body}
              </span>
            );
          })}
        </li>
      ))}
    </ol>
  );
}
