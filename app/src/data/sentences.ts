/**
 * Everyday sentences to practise, chosen so (almost) every word has a sign in SignSetu's dictionary.
 * `gloss` is what the converter gives; a test keeps the two in step.
 */
export interface Sentence {
  en: string;
  gloss: string;
  topic: string;
}

export const SENTENCE_TOPICS = ['Greetings', 'About Me & Family', 'Daily Life', 'Time & Plans', 'Questions', 'Saying No'] as const;

export const SENTENCES: Sentence[] = [
  { topic: 'Greetings', en: 'Good morning, how are you?', gloss: 'GOOD-MORNING · HOW-ARE-YOU' },
  { topic: 'Greetings', en: 'What is your name?', gloss: 'WHAT-IS-YOUR-NAME' },
  { topic: 'Greetings', en: 'Thank you, friend.', gloss: 'THANK-YOU · FRIEND' },
  { topic: 'Greetings', en: 'Good night, mother.', gloss: 'GOOD-NIGHT · MOTHER' },
  { topic: 'Greetings', en: 'Hello, I am deaf.', gloss: 'HELLO · I DEAF' },

  { topic: 'About Me & Family', en: 'My mother is a teacher.', gloss: 'MY MOTHER TEACHER' },
  { topic: 'About Me & Family', en: 'My father is a doctor.', gloss: 'MY FATHER DOCTOR' },
  { topic: 'About Me & Family', en: 'My friend is deaf.', gloss: 'MY FRIEND DEAF' },
  { topic: 'About Me & Family', en: 'My grandmother is old.', gloss: 'MY GRANDMOTHER OLD' },
  { topic: 'About Me & Family', en: 'My sister is a student.', gloss: 'MY SISTER STUDENT' },
  { topic: 'About Me & Family', en: 'I am happy today.', gloss: 'TODAY I HAPPY' },

  { topic: 'Daily Life', en: 'In the morning I drink tea.', gloss: 'MORNING I TEA DRINK' },
  { topic: 'Daily Life', en: 'The baby is crying.', gloss: 'BABY CRY' },
  { topic: 'Daily Life', en: 'Close the door.', gloss: 'DOOR CLOSE' },
  { topic: 'Daily Life', en: 'The big dog is in the house.', gloss: 'DOG BIG HOUSE' },
  { topic: 'Daily Life', en: 'The cat is small and white.', gloss: 'CAT SMALL WHITE' },
  { topic: 'Daily Life', en: 'My brother drinks tea.', gloss: 'MY BROTHER TEA DRINK' },
  { topic: 'Daily Life', en: 'The new shirt is expensive.', gloss: 'SHIRT NEW EXPENSIVE' },

  { topic: 'Time & Plans', en: 'Yesterday I was sick.', gloss: 'YESTERDAY I SICK' },
  { topic: 'Time & Plans', en: 'The doctor gave me medicine yesterday.', gloss: 'YESTERDAY DOCTOR I MEDICINE GIVE' },
  { topic: 'Time & Plans', en: 'We clean the house on Saturday.', gloss: 'SATURDAY WE HOUSE CLEAN' },
  { topic: 'Time & Plans', en: 'On Sunday the family will cook.', gloss: 'SUNDAY FAMILY COOK' },
  { topic: 'Time & Plans', en: 'Tomorrow my father will come.', gloss: 'TOMORROW MY FATHER COME' },
  { topic: 'Time & Plans', en: 'The train is slow today.', gloss: 'TODAY TRAIN SLOW' },
  { topic: 'Time & Plans', en: 'Tomorrow I have an exam.', gloss: 'TOMORROW I EXAM HAVE' },

  { topic: 'Questions', en: 'Is the tea hot?', gloss: 'TEA HOT' },
  { topic: 'Questions', en: 'Are you deaf?', gloss: 'YOU DEAF' },
  { topic: 'Questions', en: 'Where is the hospital?', gloss: 'HOSPITAL WHERE' },
  { topic: 'Questions', en: 'Who is your teacher?', gloss: 'YOUR TEACHER WHO' },
  { topic: 'Questions', en: 'Where is the train station?', gloss: 'TRAIN-STATION WHERE' },

  { topic: 'Saying No', en: 'I do not drink tea.', gloss: 'I TEA DRINK NOT' },
  { topic: 'Saying No', en: 'The girl is not sick.', gloss: 'GIRL SICK NOT' },
  { topic: 'Saying No', en: 'The water is not cold.', gloss: 'WATER COLD NOT' },
];
