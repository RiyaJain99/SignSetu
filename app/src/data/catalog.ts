import { useEffect, useState } from 'react';
import { LESSONS, type Lesson } from './lessons';
import type { SignRecording } from '../lib/types';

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
  lesson?: Lesson;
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

export function loadCatalog(): Promise<SignEntry[]> {
  if (!catalogPromise) {
    catalogPromise = fetch(`${base}references/index.json`)
      .then((r) => (r.ok ? (r.json() as Promise<IndexFile>) : { signs: [] }))
      .catch(() => ({ signs: [] }) as IndexFile)
      .then((idx) => {
        const byId = new Map<string, SignEntry>();
        for (const s of idx.signs) byId.set(s.id, { id: s.id, en: titleCase(s.en), category: canonical(s.category), hasReference: true });
        for (const l of LESSONS) {
          // curated lessons may use a different id from the dataset (e.g. "thankyou" vs "thank-you")
          const match = byId.get(l.id) ?? byId.get(slug(l.title));
          if (match) match.lesson = l;
          else byId.set(l.id, { id: l.id, en: l.title, category: canonical(l.category.toLowerCase()), hasReference: false, lesson: l });
        }
        return [...byId.values()].sort((a, b) => a.category.localeCompare(b.category) || a.en.localeCompare(b.en));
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
