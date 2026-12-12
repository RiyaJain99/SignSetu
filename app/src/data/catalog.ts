import { useEffect, useState } from 'react';
import { LESSONS, type Lesson } from './lessons';
import type { Point3, SignRecording } from '../lib/types';

/**
 * The sign catalogue: every sign the app can teach. Built from
 * public/references/index.json (written by tools/colab/include_to_landmarks.ipynb)
 * plus the hand-written lessons in lessons.ts, which add illustrations and coaching text.
 */
export interface SignEntry {
  id: string;
  en: string;
  category: string;
  hasReference: boolean;
  /** 'motion' signs are checked from a recording; 'static' ones (letters, numbers) from a held handshape */
  kind: 'motion' | 'static';
  lesson?: Lesson;
}

/** Hand-shape templates for a still sign (public/references/static/<id>.json). */
export interface StaticReference {
  id: string;
  en: string;
  module: string;
  hands: number;
  samples: { hands: Point3[][]; source?: string }[];
}

interface IndexFile {
  source?: string;
  signs: { id: string; en: string; category: string }[];
}

const base = import.meta.env.BASE_URL;
let catalogPromise: Promise<SignEntry[]> | null = null;

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** Fold the hand-written lesson categories into the dataset's topic names, so Learn has one unit per topic. */
const CATEGORY_ALIASES: Record<string, string> = {
  Greetings: 'Greetings & Phrases',
  'Questions & Phrases': 'Greetings & Phrases',
  'Daily Needs': 'Everyday Words',
  'Family & Play': 'Family & People',
};
const canonical = (c: string) => CATEGORY_ALIASES[titleCase(c)] ?? titleCase(c);
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Learning path: the alphabet first, then numbers, then word topics. */
export const MODULE_ORDER = ['Alphabet', 'Numbers'];
const rank = (c: string) => {
  const i = MODULE_ORDER.indexOf(c);
  return i < 0 ? MODULE_ORDER.length : i;
};

/** A–Z and 0–9 always exist in the path; templates mark which ones can be checked yet. */
function stillSigns(idx: { signs: { id: string; en: string; module: string }[] }): SignEntry[] {
  const have = new Set(idx.signs.map((s) => s.id));
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => ({ id: `letter-${c.toLowerCase()}`, en: c, category: 'Alphabet' }));
  const numbers = Array.from({ length: 10 }, (_, n) => ({ id: `number-${n}`, en: String(n), category: 'Numbers' }));
  const extra = idx.signs.filter((s) => !letters.some((l) => l.id === s.id) && !numbers.some((n) => n.id === s.id)).map((s) => ({ id: s.id, en: s.en, category: s.module }));
  return [...letters, ...numbers, ...extra].map((s) => ({ ...s, hasReference: have.has(s.id), kind: 'static' as const }));
}

const getJson = <T,>(url: string, empty: T): Promise<T> =>
  fetch(url)
    .then((r) => (r.ok ? (r.json() as Promise<T>) : empty))
    .catch(() => empty);

export function loadCatalog(): Promise<SignEntry[]> {
  if (!catalogPromise) {
    catalogPromise = Promise.all([
      getJson<IndexFile>(`${base}references/index.json`, { signs: [] }),
      getJson<{ signs: { id: string; en: string; module: string }[] }>(`${base}references/static/index.json`, { signs: [] }),
    ]).then(([idx, still]) => {
        const byId = new Map<string, SignEntry>();
        for (const s of stillSigns(still)) byId.set(s.id, s);
        for (const s of idx.signs) byId.set(s.id, { id: s.id, en: titleCase(s.en), category: canonical(s.category), hasReference: true, kind: 'motion' });
        for (const l of LESSONS) {
          // curated lessons may use a different id from the dataset (e.g. "thankyou" vs "thank-you")
          const match = byId.get(l.id) ?? byId.get(slug(l.title));
          if (match) match.lesson = l;
          else byId.set(l.id, { id: l.id, en: l.title, category: canonical(l.category.toLowerCase()), hasReference: false, kind: 'motion', lesson: l });
        }
        const all = [...byId.values()];
        const pos = new Map(all.map((s, i) => [s.id, i]));
        // keep A–Z / 0–9 in their natural order; words alphabetically within each topic
        return all.sort((a, b) => rank(a.category) - rank(b.category) || (rank(a.category) < MODULE_ORDER.length ? pos.get(a.id)! - pos.get(b.id)! : a.category.localeCompare(b.category) || a.en.localeCompare(b.en)));
      });
  }
  return catalogPromise;
}

export function useCatalog() {
  const [signs, setSigns] = useState<SignEntry[] | null>(null);
  useEffect(() => {
    let live = true;
    loadCatalog().then((s) => live && setSigns(s));
    return () => {
      live = false;
    };
  }, []);
  return signs;
}

export function categoriesOf(signs: SignEntry[]): string[] {
  return [...new Set(signs.map((s) => s.category))];
}

const refCache = new Map<string, Promise<SignRecording | null>>();
/** Reference landmarks for a sign, fetched on demand (not precached: there can be hundreds). */
export function loadReference(id: string): Promise<SignRecording | null> {
  if (!refCache.has(id)) {
    refCache.set(
      id,
      fetch(`${base}references/${id}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<SignRecording>) : null))
        .catch(() => null),
    );
  }
  return refCache.get(id)!;
}

const staticCache = new Map<string, Promise<StaticReference | null>>();
/** Hand-shape templates for a letter or number. */
export function loadStaticReference(id: string): Promise<StaticReference | null> {
  if (!staticCache.has(id)) staticCache.set(id, getJson<StaticReference | null>(`${base}references/static/${id}.json`, null));
  return staticCache.get(id)!;
}
