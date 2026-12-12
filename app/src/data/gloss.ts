/**
 * English → ISL gloss, by rule. This is a teaching approximation, not a translator:
 * Indian Sign Language has its own grammar (space, facial expression, directional verbs)
 * that word order alone cannot capture, and signing varies by region. The rules below are the
 * common, well-described patterns: time first, topic before comment, verb last (SOV),
 * describing words after the thing, NOT after the verb, question words at the end, and no
 * articles, "is/am/are" or verb tenses.
 */

export interface VocabEntry {
  id: string;
  en: string;
  category: string;
  hasReference: boolean;
}

export type Role = 'time' | 'wh' | 'neg' | 'verb' | 'modal' | 'adj' | 'pronoun' | 'phrase' | 'other';

export interface GlossToken {
  /** the gloss shown to the learner, in capitals (e.g. "TOMORROW", "MY") */
  gloss: string;
  /** the English word(s) it came from */
  from: string;
  role: Role;
  /** catalog id of the sign, when SignSetu has one */
  signId?: string;
  /** a caveat when the linked sign is only close (e.g. "my" checked against "I") */
  approx?: string;
}

export type RuleId = 'phrase' | 'drop' | 'time' | 'verb' | 'adj' | 'neg' | 'wh' | 'yesno' | 'tense' | 'plural' | 'possessive';

export interface Step {
  rule: RuleId;
  text: string;
}

export interface Clause {
  tokens: GlossToken[];
  question?: 'wh' | 'yn';
}

export interface GlossResult {
  english: string;
  clauses: Clause[];
  /** all clauses in signing order */
  tokens: GlossToken[];
  /** what was changed and why, in the order the rules ran */
  steps: Step[];
  /** facial grammar (non-manual markers) to add while signing */
  face: string[];
}

// ---------- word lists ----------

const ARTICLES = new Set(['a', 'an', 'the']);
const BE = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
const DO = new Set(['do', 'does', 'did']);
const FUTURE = new Set(['will', 'shall']);
/** little words ISL leaves out: place and direction are shown in space instead */
const PREPS = new Set(['to', 'in', 'on', 'at', 'of', 'into']);
const CONJ_DROP = new Set(['and']);
const NEG = new Set(['not', 'never', 'no']);
const WH = new Set(['what', 'where', 'who', 'whom', 'whose', 'when', 'why', 'which', 'how']);
const MODALS = new Set(['can', 'could', 'must', 'should', 'may', 'might']);
const TIME = new Set([
  'today', 'tomorrow', 'yesterday', 'now', 'tonight', 'later', 'soon', 'always', 'daily', 'everyday',
  'morning', 'afternoon', 'evening', 'night', 'week', 'month', 'year', 'weekend',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'summer', 'winter', 'monsoon',
]);
/** words that join a following time word: "last week", "next Monday", "every day" */
const TIME_LEAD = new Set(['last', 'next', 'every', 'this']);
const DAYLIKE = new Set(['day', 'days']);

const VERBS = new Set([
  'go', 'come', 'eat', 'drink', 'give', 'take', 'bring', 'cook', 'want', 'need', 'like', 'love', 'have', 'see', 'look', 'watch',
  'read', 'write', 'play', 'study', 'learn', 'teach', 'work', 'sleep', 'help', 'know', 'understand', 'live', 'buy', 'sell', 'open',
  'close', 'clean', 'jump', 'hug', 'pour', 'sign', 'call', 'sit', 'stand', 'walk', 'run', 'wash', 'make', 'meet', 'wait', 'cry',
  'exercise', 'paint', 'dream', 'switch', 'speak', 'talk', 'say', 'tell', 'ask', 'answer', 'think', 'feel', 'forget', 'remember',
  'finish', 'start', 'stop', 'use', 'pay', 'send', 'find', 'lose', 'win', 'drive', 'ride', 'fly', 'swim', 'dance', 'sing', 'laugh',
  'smile', 'listen', 'hear', 'visit', 'travel', 'cut', 'break', 'fall', 'grow', 'carry', 'put', 'keep', 'bath', 'bathe', 'brush',
  'do', 'get', 'try', 'agree', 'marry', 'attack', 'die', 'kill', 'hurt', 'pray', 'celebrate', 'enjoy', 'hate', 'miss', 'stay',
]);
const ADJ_EXTRA = new Set([
  'happy', 'sad', 'angry', 'hungry', 'thirsty', 'tired', 'sleepy', 'busy', 'free', 'sick', 'fine', 'well', 'ready', 'late', 'early',
  'beautiful', 'ugly', 'nice', 'clever', 'kind', 'deaf', 'blind', 'favourite', 'favorite', 'many', 'much', 'more', 'every', 'all', 'some',
  'first', 'last', 'next', 'other', 'same', 'different', 'important', 'easy', 'difficult', 'big', 'large', 'small', 'little',
]);

/** "my" and friends: ISL uses a flat hand (palm towards the person) where "I"/"you" point */
const PRONOUNS: Record<string, { gloss: string; sign: string; poss?: boolean }> = {
  i: { gloss: 'I', sign: 'i' },
  me: { gloss: 'I', sign: 'i' },
  myself: { gloss: 'I', sign: 'i' },
  my: { gloss: 'MY', sign: 'i', poss: true },
  mine: { gloss: 'MY', sign: 'i', poss: true },
  you: { gloss: 'YOU', sign: 'you' },
  your: { gloss: 'YOUR', sign: 'you', poss: true },
  yours: { gloss: 'YOUR', sign: 'you', poss: true },
  he: { gloss: 'HE', sign: 'he' },
  him: { gloss: 'HE', sign: 'he' },
  his: { gloss: 'HIS', sign: 'he', poss: true },
  she: { gloss: 'SHE', sign: 'she' },
  her: { gloss: 'SHE', sign: 'she' },
  hers: { gloss: 'HER', sign: 'she', poss: true },
  we: { gloss: 'WE', sign: 'we' },
  us: { gloss: 'WE', sign: 'we' },
  our: { gloss: 'OUR', sign: 'we', poss: true },
  ours: { gloss: 'OUR', sign: 'we', poss: true },
  they: { gloss: 'THEY', sign: 'they' },
  them: { gloss: 'THEY', sign: 'they' },
  their: { gloss: 'THEIR', sign: 'they', poss: true },
  it: { gloss: 'IT', sign: 'it' },
  its: { gloss: 'ITS', sign: 'it', poss: true },
};

/** everyday words that map onto a sign in the dictionary under another name */
const ALIASES: Record<string, string> = {
  big: 'big-large', large: 'big-large', small: 'small-little', little: 'small-little',
  phone: 'cell-phone', mobile: 'cell-phone', shop: 'store-or-shop', store: 'store-or-shop', road: 'street-or-road', street: 'street-or-road',
  home: 'house', mom: 'mother', mum: 'mother', mummy: 'mother', maa: 'mother', mother: 'mother', dad: 'father', daddy: 'father', papa: 'father',
  tv: 'television', kid: 'child', station: 'train-station', grandma: 'grandmother', grandpa: 'grandfather', hi: 'hello', thanks: 'thank-you',
  photo: 'photograph', clothes: 'clothing', pants: 'pant', trousers: 'pant', shoe: 'shoes', tshirt: 't-shirt', monsoon: 'ex-monsoon',
  race: 'race-ethnicity', okay: 'alright', ok: 'alright', vegetable: 'vegetables', sir: 'man', madam: 'woman', ill: 'sick', unwell: 'sick',
  lady: 'woman', gentleman: 'man', fedup: 'fedup',
};

/** irregular forms → base word (and whether it was past tense) */
const IRREGULAR: Record<string, [string, boolean]> = {
  went: ['go', true], gone: ['go', true], goes: ['go', false], gave: ['give', true], given: ['give', true], ate: ['eat', true], eaten: ['eat', true],
  drank: ['drink', true], drunk: ['drink', true], came: ['come', true], saw: ['see', true], seen: ['see', true], had: ['have', true], has: ['have', false],
  made: ['make', true], took: ['take', true], taken: ['take', true], wrote: ['write', true], written: ['write', true], bought: ['buy', true],
  brought: ['bring', true], taught: ['teach', true], thought: ['think', true], slept: ['sleep', true], met: ['meet', true], sat: ['sit', true],
  stood: ['stand', true], ran: ['run', true], spoke: ['speak', true], said: ['say', true], told: ['tell', true], felt: ['feel', true],
  forgot: ['forget', true], knew: ['know', true], found: ['find', true], lost: ['lose', true], won: ['win', true], drove: ['drive', true],
  rode: ['ride', true], flew: ['fly', true], swam: ['swim', true], sang: ['sing', true], heard: ['hear', true], paid: ['pay', true],
  sent: ['send', true], broke: ['break', true], fell: ['fall', true], grew: ['grow', true], kept: ['keep', true], got: ['get', true],
  read: ['read', false], cut: ['cut', false], put: ['put', false], did: ['do', true], does: ['do', false], died: ['die', true],
  children: ['child', false], men: ['man', false], women: ['woman', false], people: ['person', false], mice: ['mouse', false],
  feet: ['foot', false], teeth: ['tooth', false], wives: ['wife', false], knives: ['knife', false],
};

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'], [/\bi'm\b/g, 'i am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'], [/'d\b/g, ' would'],
  [/\blet's\b/g, 'let us'], [/\b(it|he|she|that|what|where|who|how|there|here|when|why)'s\b/g, '$1 is'], [/'s\b/g, ''], [/s'\b/g, 's'],
];

// ---------- helpers ----------

const norm = (s: string) => s.toLowerCase().replace(/[()]/g, ' ').replace(/[^a-z0-9' -]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
const up = (s: string) => s.toUpperCase().replace(/ /g, '-');

export interface Lexicon {
  byKey: Map<string, VocabEntry>;
  /** multi-word keys, longest first */
  phrases: string[][];
  adjectives: Set<string>;
}

/** Index the sign catalog by every English form it can be typed as. */
export function buildLexicon(vocab: VocabEntry[]): Lexicon {
  const byKey = new Map<string, VocabEntry>();
  const byId = new Map(vocab.map((v) => [v.id, v]));
  const adjectives = new Set(ADJ_EXTRA);
  for (const v of vocab) {
    if (v.category === 'Alphabet' || v.category === 'Numbers') continue;
    const k = norm(v.en);
    if (!byKey.has(k)) byKey.set(k, v);
    const idk = norm(v.id);
    if (!byKey.has(idk)) byKey.set(idk, v);
    if (/adjective|colour/i.test(v.category)) for (const w of k.split(' ')) adjectives.add(w);
  }
  for (const [alias, id] of Object.entries(ALIASES)) {
    const v = byId.get(id);
    if (v && !byKey.has(alias)) byKey.set(alias, v);
  }
  const phrases = [...byKey.keys()].filter((k) => k.includes(' ')).map((k) => k.split(' ')).sort((a, b) => b.length - a.length);
  return { byKey, phrases, adjectives };
}

/** Base form of a word, and whether it showed past tense or a plural. */
export function lemma(w: string, lex: Lexicon): { base: string; past: boolean; plural: boolean } {
  if (lex.byKey.has(w) || VERBS.has(w)) return { base: w, past: false, plural: false };
  const irr = IRREGULAR[w];
  if (irr) return { base: irr[0], past: irr[1], plural: ['children', 'men', 'women', 'people', 'mice', 'feet', 'teeth', 'wives', 'knives'].includes(w) };
  const known = (b: string) => lex.byKey.has(b) || VERBS.has(b) || lex.adjectives.has(b);
  const tries: [string, 'past' | 'plural' | 'ing' | 's'][] = [];
  if (w.endsWith('ies')) tries.push([w.slice(0, -3) + 'y', 's']);
  if (w.endsWith('es')) tries.push([w.slice(0, -2), 's']);
  if (w.endsWith('s') && !w.endsWith('ss')) tries.push([w.slice(0, -1), 's']);
  if (w.endsWith('ied')) tries.push([w.slice(0, -3) + 'y', 'past']);
  if (w.endsWith('ed')) tries.push([w.slice(0, -2), 'past'], [w.slice(0, -1), 'past'], [w.slice(0, -3), 'past']);
  if (w.endsWith('ing')) tries.push([w.slice(0, -3), 'ing'], [w.slice(0, -3) + 'e', 'ing'], [w.slice(0, -4), 'ing']);
  for (const [b, kind] of tries) {
    if (b.length > 1 && known(b)) return { base: b, past: kind === 'past', plural: kind === 's' && !VERBS.has(b) };
  }
  return { base: w, past: false, plural: false };
}

interface Raw {
  words: string[];
  end: string;
}

/** Split into clauses at punctuation and at "but / because / so" (kept as their own word). */
function clausesOf(text: string): Raw[] {
  let t = text.replace(/[’‘`]/g, "'").toLowerCase();
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  const out: Raw[] = [];
  for (const m of t.matchAll(/([^,.!?;]+)([,.!?;]*)/g)) {
    const words = norm(m[1]).split(' ').filter(Boolean);
    if (!words.length) continue;
    const end = m[2].includes('?') ? '?' : m[2].charAt(0);
    // break at linking words so each part is reordered on its own
    let cur: string[] = [];
    for (const w of words) {
      if ((w === 'but' || w === 'because' || w === 'so') && cur.length) {
        out.push({ words: cur, end: '' });
        cur = [w];
      } else cur.push(w);
    }
    out.push({ words: cur, end });
  }
  return out;
}

function lookup(base: string, lex: Lexicon): VocabEntry | undefined {
  return lex.byKey.get(base);
}

// ---------- the converter ----------

export function toGloss(english: string, lex: Lexicon): GlossResult {
  const steps: Step[] = [];
  const face: string[] = [];
  const dropped = new Set<string>();
  const say = (rule: RuleId, text: string) => {
    if (!steps.some((s) => s.text === text)) steps.push({ rule, text });
  };
  let sawPast = false;
  let sawFuture = false;
  let sawTimeWord = false;
  const plurals: string[] = [];
  const possessives: string[] = [];
  const clauses: Clause[] = [];

  for (const raw of clausesOf(english)) {
    const w = raw.words;
    const first = w[0];
    const isWhQ = w.some((x) => WH.has(x)) && (raw.end === '?' || WH.has(first));
    const isYnQ = !isWhQ && raw.end === '?' && (BE.has(first) || DO.has(first) || MODALS.has(first) || FUTURE.has(first));
    const toks: GlossToken[] = [];

    for (let i = 0; i < w.length; i++) {
      // 1. fixed phrases that have their own sign ("thank you", "good morning", "what is your name")
      const ph = lex.phrases.find((p) => p.every((x, k) => w[i + k] === x));
      if (ph) {
        const v = lookup(ph.join(' '), lex)!;
        toks.push({ gloss: up(v.en.toLowerCase()), from: ph.join(' '), role: 'phrase', signId: v.id });
        say('phrase', `"${ph.join(' ')}" is one sign in ISL, so it stays together.`);
        i += ph.length - 1;
        continue;
      }
      const x = w[i];
      const next = w[i + 1];
      // 2. words ISL does not sign
      if (ARTICLES.has(x) || CONJ_DROP.has(x)) {
        dropped.add(x);
        continue;
      }
      if (BE.has(x)) {
        dropped.add(x);
        continue;
      }
      if (FUTURE.has(x)) {
        sawFuture = true;
        dropped.add(x);
        continue;
      }
      if (DO.has(x) && (next === 'not' || i === 0 || (next && (PRONOUNS[next] || ARTICLES.has(next))))) {
        // helper "do" in questions and negatives
        dropped.add(x);
        continue;
      }
      if (x === 'going' && next === 'to' && w[i + 2] && VERBS.has(lemma(w[i + 2], lex).base)) {
        sawFuture = true;
        dropped.add('going to');
        i++;
        continue;
      }
      if (PREPS.has(x)) {
        dropped.add(x);
        continue;
      }
      if (x === 'please' && i > 0) {
        // keep "please" but sign it at the start of the request
        toks.unshift({ gloss: 'PLEASE', from: x, role: 'other' });
        continue;
      }
      // 3. classify what is left
      const pr = PRONOUNS[x];
      if (pr) {
        const v = lex.byKey.get(pr.sign) ?? [...lex.byKey.values()].find((e) => e.id === pr.sign);
        const approx = pr.poss && v ? `ISL signs "${x}" with a flat hand facing the person; SignSetu checks it against the sign for ${up(pr.sign)}, so small differences are fine.` : undefined;
        if (pr.poss) possessives.push(x);
        toks.push({ gloss: pr.gloss, from: x, role: 'pronoun', signId: v?.id, approx });
        continue;
      }
      if (NEG.has(x) && !(x === 'no' && i === 0)) {
        toks.push({ gloss: 'NOT', from: x === 'never' ? 'never' : x, role: 'neg', signId: lookup(x, lex)?.id });
        if (x === 'never') toks[toks.length - 1].gloss = 'NEVER';
        continue;
      }
      if (WH.has(x) && isWhQ) {
        let g = up(x);
        let from = x;
        if (x === 'how' && (next === 'many' || next === 'much')) {
          g = `HOW-${up(next)}`;
          from = `how ${next}`;
          i++;
        }
        toks.push({ gloss: g, from, role: 'wh', signId: lookup(from, lex)?.id });
        continue;
      }
      if (TIME_LEAD.has(x) && next && (TIME.has(next) || DAYLIKE.has(next))) {
        // "this morning" is just MORNING; "next week" is NEXT WEEK
        if (x !== 'this') toks.push({ gloss: up(x), from: x, role: 'time', signId: lookup(x, lex)?.id });
        const b = next === 'days' ? 'day' : next;
        toks.push({ gloss: up(b), from: next, role: 'time', signId: lookup(b, lex)?.id });
        sawTimeWord = true;
        i++;
        continue;
      }
      const { base, past, plural } = lemma(x, lex);
      if (past && VERBS.has(base)) sawPast = true;
      if (plural && lookup(base, lex)) plurals.push(x);
      const v = lookup(base, lex);
      // "night" etc. only count as time when they say when (not "a long night")
      if (TIME.has(base)) {
        toks.push({ gloss: up(base), from: x, role: 'time', signId: v?.id });
        sawTimeWord = true;
        continue;
      }
      const role: Role = MODALS.has(base) ? 'modal' : VERBS.has(base) && !(v && lex.adjectives.has(base)) && !isNounHere(w, i) ? 'verb' : lex.adjectives.has(base) ? 'adj' : 'other';
      // an alias like "mom" is glossed with the dictionary word (MOTHER)
      const gloss = v && ALIASES[base] && !v.en.trim().includes(' ') ? up(v.en.toLowerCase()) : up(base);
      toks.push({ gloss, from: x, role, signId: v?.id });
    }

    // 4. reorder: TIME · TOPIC/OBJECT (nouns before their describing words) · VERB · NOT · QUESTION WORD
    const time = toks.filter((t) => t.role === 'time');
    const verbs = toks.filter((t) => t.role === 'verb');
    const modals = toks.filter((t) => t.role === 'modal');
    const neg = toks.filter((t) => t.role === 'neg');
    const wh = toks.filter((t) => t.role === 'wh');
    let rest = toks.filter((t) => !['time', 'verb', 'modal', 'neg', 'wh'].includes(t.role));

    // describing word(s) before a thing → thing first: "big red car" → CAR BIG RED
    const swapped: string[] = [];
    for (let k = 0; k < rest.length; k++) {
      if (rest[k].role !== 'adj') continue;
      let j = k;
      while (j < rest.length && rest[j].role === 'adj') j++;
      const noun = rest[j];
      if (noun && noun.role === 'other' && j > k) {
        const adjs = rest.slice(k, j);
        rest = [...rest.slice(0, k), noun, ...adjs, ...rest.slice(j + 1)];
        swapped.push(`${adjs.map((a) => a.from).join(' ')} ${noun.from} → ${noun.gloss} ${adjs.map((a) => a.gloss).join(' ')}`);
        k = j;
      }
    }
    const ordered = [...time, ...rest, ...verbs, ...modals, ...neg, ...wh];
    const idx = (t: GlossToken) => toks.indexOf(t);

    if (time.length && time.some((t) => idx(t) !== time.indexOf(t)))
      say('time', `Time comes first: ${time.map((t) => t.gloss).join(' ')} moves to the start, so everyone knows when it happens before anything else.`);
    if (swapped.length) say('adj', `Describing words come after the thing they describe: ${swapped.join('; ')}.`);
    const verbMoved = verbs.some((v) => toks.slice(idx(v) + 1).some((t) => t.role === 'other' || t.role === 'pronoun' || t.role === 'adj'));
    if (verbMoved) say('verb', `The action goes after who or what it is about (subject, object, then verb): ${verbs.map((v) => v.gloss).join(' ')} moves towards the end.`);
    if (modals.length && toks.slice(idx(modals[0]) + 1).some((t) => t.role !== 'neg' && t.role !== 'wh')) say('verb', `${modals.map((m) => m.gloss).join(' ')} comes after the action, like a comment on it.`);
    if (neg.length && toks.slice(idx(neg[0]) + 1).some((t) => t.role !== 'wh')) say('neg', `${neg[0].gloss} comes after the action or describing word it cancels, often with a head shake.`);
    if (wh.length) {
      if (toks.slice(idx(wh[0]) + 1).length) say('wh', `Question words go at the end: ${wh.map((t) => t.gloss).join(' ')} moves to the last place.`);
      else say('wh', `The question word ${wh[0].gloss} is already at the end, which is where ISL puts it.`);
    }
    if (isWhQ && !face.includes(FACE_WH)) face.push(FACE_WH);
    if (isYnQ) {
      if (!face.includes(FACE_YN)) face.push(FACE_YN);
      say('yesno', 'Yes/no questions keep the same signs as the statement. Your eyebrows turn it into a question.');
    }
    if (neg.length && !face.includes(FACE_NEG)) face.push(FACE_NEG);
    if (!ordered.length) continue;
    clauses.push({ tokens: ordered, question: isWhQ ? 'wh' : isYnQ ? 'yn' : undefined });
  }

  if (dropped.size) {
    const d = [...dropped];
    const has = (set: Set<string> | string[]) => d.filter((x) => (Array.isArray(set) ? set.includes(x) : set.has(x)));
    const q = (xs: string[]) => xs.map((x) => `"${x}"`).join(', ');
    const parts: string[] = [];
    if (has(ARTICLES).length) parts.push(`${q(has(ARTICLES))}: ISL has no articles`);
    if (has(BE).length) parts.push(`${q(has(BE))}: no sign for is/am/are, the describing word does the job`);
    if (has(DO).length) parts.push(`${q(has(DO))}: helper word, not signed`);
    if (has([...FUTURE, 'going to']).length) parts.push(`${q(has([...FUTURE, 'going to']))}: the future is shown with a time word instead`);
    if (has(PREPS).length) parts.push(`${q(has(PREPS))}: places and directions are shown by pointing or moving in space`);
    if (has(CONJ_DROP).length) parts.push(`"and": usually left out, the signs are just listed`);
    steps.unshift({ rule: 'drop', text: `Left out ${parts.join('; ')}.` });
  }
  if (sawPast || sawFuture) {
    const what = sawPast && sawFuture ? 'past and future' : sawPast ? 'past' : 'future';
    say('tense', sawTimeWord ? `ISL verbs do not change for ${what}. The time word at the start already says when.` : `ISL verbs do not change for ${what}. Add a time word (YESTERDAY, TOMORROW, BEFORE, LATER) at the start to show when.`);
  }
  if (plurals.length) say('plural', `No plural endings: ${plurals.map((p) => `"${p}"`).join(', ')} is signed in its base form. Add a number, MANY, or repeat the sign to show more than one.`);
  if (possessives.length) say('possessive', `"${possessives[0]}" is a possessive: in ISL it is a flat hand (palm facing the owner), not the pointing finger used for I/YOU.`);

  return { english: english.trim(), clauses, tokens: clauses.flatMap((c) => c.tokens), steps, face };
}

export const FACE_WH = 'Question-word questions: lower and pull your eyebrows together, and lean a little forward on the last sign.';
export const FACE_YN = 'Yes/no questions: raise your eyebrows and tilt your head slightly forward, and hold the last sign a moment.';
export const FACE_NEG = 'Shake your head gently while you sign NOT.';

/** a word that looks like a verb but is used as a thing: "the break", "a dream", "my work" */
function isNounHere(w: string[], i: number): boolean {
  const prev = w[i - 1];
  return !!prev && (ARTICLES.has(prev) || ['my', 'your', 'his', 'her', 'our', 'their', 'its', 'this', 'that'].includes(prev));
}

/** Plain gloss line, e.g. "TOMORROW I SCHOOL GO". */
export const glossLine = (r: GlossResult) => r.clauses.map((c) => c.tokens.map((t) => t.gloss).join(' ')).join(' · ');
