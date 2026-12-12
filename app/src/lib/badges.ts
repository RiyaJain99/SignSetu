import type { SignEntry } from '../data/catalog';
import { dayStreak, isMastered, type QuizRun, type SentenceRun, type SignProgress, type SpellRun } from './progress';

export interface Badge {
  id: string;
  icon: string;
  title: string;
  how: string;
  earned: boolean;
  /** 0–1 towards earning it */
  progress: number;
}

interface Input {
  store: Record<string, SignProgress>;
  meta: { days: Record<string, { attempts: number; passes: number }>; quizzes: QuizRun[]; spells?: SpellRun[]; sentences?: SentenceRun[] };
  catalog: SignEntry[];
}

const frac = (n: number, of: number) => Math.min(1, of ? n / of : 0);

/** Every badge, earned or not, worked out from saved progress (nothing extra is stored). */
export function badges({ store, meta, catalog }: Input): Badge[] {
  const passed = (id: string) => (store[id]?.passes ?? 0) > 0;
  const mastered = Object.values(store).filter(isMastered).length;
  const totalPasses = Object.values(store).reduce((n, p) => n + p.passes, 0);
  const letters = catalog.filter((s) => s.category === 'Alphabet' && s.hasReference);
  const numbers = catalog.filter((s) => s.category === 'Numbers' && s.hasReference);
  const lettersDone = letters.filter((s) => passed(s.id)).length;
  const numbersDone = numbers.filter((s) => passed(s.id)).length;
  const words = Object.keys(store).filter((id) => passed(id) && catalog.find((s) => s.id === id)?.kind === 'motion').length;
  const bestStreak = Math.max(0, ...meta.quizzes.map((q) => q.bestStreak));
  const perfect = meta.quizzes.some((q) => q.total >= 5 && q.correct === q.total);
  const days = dayStreak(meta.days);
  const spells = meta.spells ?? [];
  const sentences = meta.sentences ?? [];
  const fullSentences = new Set(sentences.filter((r) => r.total >= 2 && r.matched === r.total).map((r) => r.english)).size;
  const cleanWord = spells.some((r) => r.word.length >= 4 && r.clean === r.word.length);

  const b = (id: string, icon: string, title: string, how: string, progress: number): Badge => ({ id, icon, title, how, progress, earned: progress >= 1 });
  return [
    b('first', 'waving_hand', 'First Sign', 'Match any sign once', frac(totalPasses, 1)),
    b('quiz', 'quiz', 'Quiz Starter', 'Finish a quiz', frac(meta.quizzes.length, 1)),
    b('streak5', 'local_fire_department', 'On Fire', 'Get 5 right in a row in a quiz', frac(bestStreak, 5)),
    b('streak10', 'whatshot', 'Unstoppable', 'Get 10 right in a row in a quiz', frac(bestStreak, 10)),
    b('perfect', 'star', 'Perfect Quiz', 'Get every question right (5 or more)', perfect ? 1 : 0),
    b('alphabet', 'abc', 'Alphabet Ace', `Match every letter (${lettersDone}/${letters.length})`, frac(lettersDone, letters.length)),
    b('numbers', 'pin', 'Number Ninja', `Match every number (${numbersDone}/${numbers.length})`, frac(numbersDone, numbers.length)),
    b('words10', 'forum', 'Word Builder', `Match 10 different words (${Math.min(words, 10)}/10)`, frac(words, 10)),
    b('spell1', 'spellcheck', 'Spell It Out', 'Fingerspell a whole word', frac(spells.filter((r) => r.matched === r.word.length).length, 1)),
    b('spellclean', 'auto_awesome', 'Clean Hands', 'Fingerspell a word of 4+ letters with no misses', cleanWord ? 1 : 0),
    b('sentence1', 'chat', 'First Sentence', 'Sign a whole sentence (2+ signs)', frac(fullSentences, 1)),
    b('sentence5', 'menu_book', 'Storyteller', `Sign 5 different sentences (${Math.min(fullSentences, 5)}/5)`, frac(fullSentences, 5)),
    b('master10', 'workspace_premium', 'Ten Mastered', `Master 10 signs (${Math.min(mastered, 10)}/10)`, frac(mastered, 10)),
    b('days3', 'calendar_month', 'Three-Day Habit', `Practise 3 days in a row (${Math.min(days, 3)}/3)`, frac(days, 3)),
  ];
}
