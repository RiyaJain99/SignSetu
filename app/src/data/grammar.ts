import type { RuleId } from './gloss';

/**
 * Short ISL grammar lessons. Each example is checked by a test against the converter, and uses
 * words that have a sign in SignSetu (a few, like NOT or WHERE, are fingerspelled for now).
 */
export interface GrammarLesson {
  id: string;
  rule: RuleId;
  icon: string;
  title: string;
  /** one-line rule */
  short: string;
  /** a few sentences of explanation */
  body: string[];
  examples: { en: string; gloss: string }[];
  /** something to watch on the face or body */
  face?: string;
}

export const GRAMMAR: GrammarLesson[] = [
  {
    id: 'drop',
    rule: 'drop',
    icon: 'content_cut',
    title: 'Leave Out the Little Words',
    short: 'No "a / the", no "is / am / are".',
    body: [
      'ISL has no signs for articles (a, an, the) or for "is / am / are / was". "I am happy" is simply I HAPPY: the describing word does all the work.',
      'Little place words like "in", "at" and "to" are usually not signed either. Instead you point to where something is, or place the sign in the space in front of you.',
    ],
    examples: [
      { en: 'I am happy.', gloss: 'I HAPPY' },
      { en: 'The baby is crying.', gloss: 'BABY CRY' },
      { en: 'My mother is a teacher.', gloss: 'MY MOTHER TEACHER' },
    ],
  },
  {
    id: 'time',
    rule: 'time',
    icon: 'schedule',
    title: 'Time Comes First',
    short: 'Say WHEN before anything else.',
    body: [
      'An ISL sentence usually opens with the time: TODAY, YESTERDAY, TOMORROW, MORNING, a day of the week. It sets the scene for everything after it.',
      'This is also how ISL shows past and future. Verbs never change ("go / went / will go" are all GO), so the time word carries the tense.',
    ],
    examples: [
      { en: 'I am happy today.', gloss: 'TODAY I HAPPY' },
      { en: 'Yesterday I was sick.', gloss: 'YESTERDAY I SICK' },
      { en: 'We clean the house on Saturday.', gloss: 'SATURDAY WE HOUSE CLEAN' },
    ],
  },
  {
    id: 'verb',
    rule: 'verb',
    icon: 'swap_horiz',
    title: 'The Action Goes Last',
    short: 'Who · what · then the verb (SOV).',
    body: [
      'English says "I drink tea" (subject, verb, object). ISL usually says I TEA DRINK: first who, then what, and the action at the end.',
      'Many people describe ISL as topic-comment: you first set up what you are talking about, then say something about it.',
    ],
    examples: [
      { en: 'In the morning I drink tea.', gloss: 'MORNING I TEA DRINK' },
      { en: 'Close the door.', gloss: 'DOOR CLOSE' },
      { en: 'My brother drinks tea.', gloss: 'MY BROTHER TEA DRINK' },
    ],
  },
  {
    id: 'adj',
    rule: 'adj',
    icon: 'palette',
    title: 'Thing First, Then Describe It',
    short: 'DOG BIG, not "big dog".',
    body: [
      'In ISL the describing word usually comes after the thing: show the DOG, then say it is BIG. Colours work the same way: CAR RED.',
    ],
    examples: [
      { en: 'The big dog is in the house.', gloss: 'DOG BIG HOUSE' },
      { en: 'The new shirt is expensive.', gloss: 'SHIRT NEW EXPENSIVE' },
      { en: 'The cat is small and white.', gloss: 'CAT SMALL WHITE' },
    ],
  },
  {
    id: 'neg',
    rule: 'neg',
    icon: 'block',
    title: 'NOT Comes After',
    short: 'Sign the action, then NOT, with a head shake.',
    body: [
      'To say no, sign the action or describing word first, then NOT. "I do not drink tea" becomes I TEA DRINK NOT.',
      'A gentle head shake while you sign NOT is part of the grammar, not just a gesture.',
    ],
    examples: [
      { en: 'I do not drink tea.', gloss: 'I TEA DRINK NOT' },
      { en: 'The girl is not sick.', gloss: 'GIRL SICK NOT' },
    ],
    face: 'Shake your head gently on NOT.',
  },
  {
    id: 'wh',
    rule: 'wh',
    icon: 'help',
    title: 'Question Words Go Last',
    short: 'HOSPITAL WHERE?',
    body: [
      'WHAT, WHERE, WHO, WHEN, WHY and HOW-MANY usually come at the end of an ISL question: "Where is the hospital?" is HOSPITAL WHERE.',
      'Your face matters: pull your eyebrows down and together while you ask.',
    ],
    examples: [
      { en: 'Where is the hospital?', gloss: 'HOSPITAL WHERE' },
      { en: 'Who is your teacher?', gloss: 'YOUR TEACHER WHO' },
    ],
    face: 'Eyebrows down and together, lean slightly forward.',
  },
  {
    id: 'yesno',
    rule: 'yesno',
    icon: 'sentiment_satisfied',
    title: 'Yes/No Questions Use Your Face',
    short: 'Same signs, eyebrows up.',
    body: [
      'A yes/no question uses the same signs as the statement. TEA HOT with a normal face is "The tea is hot". With raised eyebrows it becomes "Is the tea hot?"',
    ],
    examples: [
      { en: 'Is the tea hot?', gloss: 'TEA HOT' },
      { en: 'Are you deaf?', gloss: 'YOU DEAF' },
    ],
    face: 'Raise your eyebrows and hold the last sign a moment.',
  },
  {
    id: 'possessive',
    rule: 'possessive',
    icon: 'back_hand',
    title: 'MY and YOUR: Flat Hand',
    short: 'Point for I/YOU, flat palm for MY/YOUR.',
    body: [
      'I and YOU are signed by pointing. MY and YOUR use a flat hand with the palm towards the owner instead.',
      'SignSetu does not have its own MY / YOUR recordings yet, so the checker compares with I / YOU. Small differences are expected there.',
    ],
    examples: [
      { en: 'My friend is deaf.', gloss: 'MY FRIEND DEAF' },
      { en: 'Tomorrow my father will come.', gloss: 'TOMORROW MY FATHER COME' },
    ],
  },
];
