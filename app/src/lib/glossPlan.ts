import { useMemo } from 'react';
import { useCatalog, type SignEntry } from '../data/catalog';
import { buildLexicon, toGloss, type GlossResult, type GlossToken, type Lexicon } from '../data/gloss';

export type TokenMark = 'todo' | 'clean' | 'retry' | 'skipped';
/** how a word will be practised: its own sign, letter by letter, or left out */
export type TokenPlan = 'sign' | 'spell' | 'skip';

/** The sign catalogue indexed for the gloss converter (null while loading). */
export function useLexicon(): { catalog: SignEntry[] | null; lex: Lexicon | null } {
  const catalog = useCatalog();
  const lex = useMemo(() => (catalog ? buildLexicon(catalog) : null), [catalog]);
  return { catalog, lex };
}

export function useGloss(text: string, lex: Lexicon | null): GlossResult | null {
  return useMemo(() => (lex && text.trim() ? toGloss(text, lex) : null), [text, lex]);
}

/** Words of 1–8 plain letters can be fingerspelled when there is no sign for them yet. */
export const spellable = (t: GlossToken) => /^[A-Z]{1,8}$/.test(t.gloss);

/** Default plan for a word: its sign if SignSetu has one with a reference, else spell short words, else skip. */
export function defaultPlan(t: GlossToken, catalog: SignEntry[]): TokenPlan {
  const s = t.signId ? catalog.find((c) => c.id === t.signId) : undefined;
  if (s) return 'sign';
  return spellable(t) && t.gloss.length <= 6 ? 'spell' : 'skip';
}

