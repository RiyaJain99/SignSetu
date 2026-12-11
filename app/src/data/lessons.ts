import { IMG } from './images';

/** Practice Studio lesson content (copy from the team's design). `id` matches the reference JSON file name. */
export interface Lesson {
  id: string;
  title: string;
  category: string;
  heroTitle: string;
  note: string;
  tip: string;
  handTip: string;
  breakdownTitle: string;
  step1: string;
  step2: string;
  parentNote: string;
  short: string;
  img: string;
}

export const LESSONS: Lesson[] = [
  {
    id: 'namaste',
    title: 'Namaste',
    category: 'GREETINGS',
    heroTitle: 'Namaste, Sign Together',
    note: 'Bring both palms together gently at chest height, fingers pointing upward with relaxed shoulders.',
    tip: 'Gentle Tip: Keep thumbs close to palms',
    handTip: 'Check two things: (1) Wrist stays relaxed below chin level, (2) Fingers touch lightly without pressing hard.',
    breakdownTitle: 'How to Shape Namaste',
    step1: 'Rest both elbows comfortably near your sides so shoulders stay relaxed.',
    step2: 'Meet palms softly at chest height with fingers pointing straight up.',
    parentNote: 'Parent note: Smile and hold the sign for two seconds before lowering your hands so your child can follow the rhythm.',
    short: 'Palms together at chest',
    img: IMG[1],
  },
  {
    id: 'water',
    title: 'Water',
    category: 'DAILY NEEDS',
    heroTitle: 'Water, Clear & Calm',
    note: 'Form a gentle W shape with three fingers raised and tap your chin twice with a soft rhythm.',
    tip: 'Gentle Tip: Keep pinky tucked in cleanly',
    handTip: 'Check two things: (1) Three fingers stay apart in a W, (2) Taps land on the side of the chin, not the lips.',
    breakdownTitle: 'How to Shape Water',
    step1: 'Raise your index, middle, and ring fingers while resting thumb over pinky.',
    step2: 'Tap the side of your chin lightly twice while keeping your wrist steady.',
    parentNote: 'Parent note: Pair the sign with a real glass of water at the table so the word sticks naturally.',
    short: 'Tap chin with three fingers',
    img: IMG[3],
  },
  {
    id: 'thankyou',
    title: 'Thank You',
    category: 'GREETINGS',
    heroTitle: 'Thank You, From Heart',
    note: 'Touch your fingertips lightly to your chin, then glide your open palm forward with a warm smile.',
    tip: 'Gentle Tip: Keep fingers together as you extend',
    handTip: 'Check two things: (1) Start right under the lower lip, (2) The palm opens up and forward as it moves.',
    breakdownTitle: 'How to Shape Thank You',
    step1: 'Start with flat fingertips resting softly just below your lower lip.',
    step2: 'Move your hand smoothly forward and slightly down toward the person.',
    parentNote: 'Parent note: Practice this sign whenever handing over a toy or snack so it feels natural.',
    short: 'Open palm forward from chin',
    img: IMG[2],
  },
  {
    id: 'mother',
    title: 'Mother',
    category: 'FAMILY & PLAY',
    heroTitle: 'Mother, Close & Warm',
    note: 'Tap your cheek gently with an open hand and relaxed thumb, keeping eye contact warm and steady.',
    tip: 'Gentle Tip: Relax wrist and spread fingers softly',
    handTip: 'Check two things: (1) Fingers stay spread and relaxed, (2) Taps are light and land on the cheek.',
    breakdownTitle: 'How to Shape Mother',
    step1: 'Open your dominant hand with fingers relaxed and palm facing inward.',
    step2: 'Tap your cheek lightly twice while keeping your expression bright.',
    parentNote: 'Parent note: Let your child tap your cheek and then their own to build turn-taking confidence.',
    short: 'Gentle tap near the cheek',
    img: IMG[4],
  },
  {
    id: 'help',
    title: 'Help',
    category: 'DAILY NEEDS',
    heroTitle: 'Help, Lift Together',
    note: 'Rest a closed fist gently on top of your open upward palm and lift both hands slightly together.',
    tip: 'Gentle Tip: Keep the fist resting on the palm as you lift',
    handTip: 'Check two things: (1) Bottom palm faces up, (2) Both hands rise together, a short lift.',
    breakdownTitle: 'How to Shape Help',
    step1: 'Hold your non-dominant hand flat, palm up, at chest height.',
    step2: 'Place your fist on it and lift both hands a little together.',
    parentNote: 'Parent note: Use this sign when your child reaches for something, then help right away.',
    short: 'Fist lifted on open palm',
    img: IMG[8],
  },
  {
    id: 'play',
    title: 'Play',
    category: 'FAMILY & PLAY',
    heroTitle: 'Play, Twist & Smile',
    note: 'Extend thumb and pinky on both hands and twist gently outward with a smile.',
    tip: 'Gentle Tip: Keep middle fingers folded down',
    handTip: 'Check two things: (1) Only thumb and pinky are out, (2) The twist comes from the wrists.',
    breakdownTitle: 'How to Shape Play',
    step1: 'Make a Y shape on both hands: thumb and pinky out.',
    step2: 'Twist both wrists outward a few times at chest height.',
    parentNote: 'Parent note: Sign Play before toy time so the sign becomes a happy signal.',
    short: 'Both hands twist gently outward',
    img: IMG[9],
  },
];

export const lessonById = (id: string | null) => {
  const k = (id ?? '').toLowerCase().replace(/[^a-z]/g, '');
  return LESSONS.find((l) => l.id === k) ?? LESSONS[0];
};
