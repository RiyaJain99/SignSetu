import { describe, expect, it } from 'vitest';
import idx from '../../public/references/index.json';
import { buildLexicon, glossLine, toGloss, type VocabEntry } from './gloss';
import { SENTENCES } from './sentences';
import { GRAMMAR } from './grammar';

const vocab: VocabEntry[] = idx.signs.map((s) => ({ id: s.id, en: s.en, category: s.category, hasReference: true }));
const lex = buildLexicon(vocab);
const g = (s: string) => glossLine(toGloss(s, lex));

describe('English → ISL gloss', () => {
  it('drops articles and is/am/are', () => {
    expect(g('The baby is crying.')).toBe('BABY CRY');
    expect(g('I am happy.')).toBe('I HAPPY');
  });
  it('puts time first', () => {
    expect(g('I am happy today.')).toBe('TODAY I HAPPY');
    expect(g('In the morning I drink tea.')).toBe('MORNING I TEA DRINK');
  });
  it('puts the verb last (SOV)', () => {
    expect(g('We clean the house on Saturday.')).toBe('SATURDAY WE HOUSE CLEAN');
    expect(g('The doctor gave me medicine yesterday.')).toBe('YESTERDAY DOCTOR I MEDICINE GIVE');
  });
  it('puts describing words after the thing', () => {
    expect(g('The big dog is in the house.')).toBe('DOG BIG HOUSE');
    expect(g('I have a new red car.')).toBe('I CAR NEW RED HAVE');
  });
  it('puts NOT after the verb, question words last', () => {
    expect(g('I do not drink tea.')).toBe('I TEA DRINK NOT');
    expect(g("I don't drink tea.")).toBe('I TEA DRINK NOT');
    expect(g('Where is the hospital?')).toBe('HOSPITAL WHERE');
    expect(g('Who is your teacher?')).toBe('YOUR TEACHER WHO');
    expect(g('How many brothers do you have?')).toBe('BROTHER YOU HAVE HOW-MANY');
  });
  it('keeps fixed phrases whole', () => {
    expect(g('What is your name?')).toBe('WHAT-IS-YOUR-NAME');
    expect(g('Good morning, how are you?')).toBe('GOOD-MORNING · HOW-ARE-YOU');
    const r = toGloss('Thank you, friend.', lex);
    expect(r.tokens.map((t) => t.signId)).toEqual(['thank-you', 'friend']);
  });
  it('marks yes/no questions with the face, not word order', () => {
    const r = toGloss('Is the tea hot?', lex);
    expect(glossLine(r)).toBe('TEA HOT');
    expect(r.clauses[0].question).toBe('yn');
    expect(r.face.length).toBe(1);
  });
  it('handles plurals and past tense', () => {
    expect(g('The children came to school on Monday.')).toBe('MONDAY CHILD SCHOOL COME');
    expect(toGloss('Tomorrow my father will come.', lex).steps.some((s) => s.rule === 'tense')).toBe(true);
  });
  it('links possessives to the pronoun sign with a caveat', () => {
    const t = toGloss('My mother is a teacher.', lex).tokens;
    expect(t.map((x) => x.gloss)).toEqual(['MY', 'MOTHER', 'TEACHER']);
    expect(t[0].signId).toBe('i');
    expect(t[0].approx).toBeTruthy();
  });
  it('every curated and lesson sentence converts to what it promises', () => {
    for (const s of [...SENTENCES, ...GRAMMAR.flatMap((l) => l.examples)]) expect(g(s.en), s.en).toBe(s.gloss);
  });
});
