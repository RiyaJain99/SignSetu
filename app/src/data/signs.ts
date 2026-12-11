/**
 * Starting vocabulary (draft, ~25 signs). Finalise with the team / an ISL expert.
 * `reference` is the landmark JSON in /public/references/<id>.json, produced by
 * tools/extract_landmarks.py from the ISLRTC dictionary video.
 */
export interface Sign {
  id: string;
  en: string;
  hi: string;
  theme: 'family' | 'food' | 'daily';
}

export const SIGNS: Sign[] = [
  { id: 'mother', en: 'Mother', hi: 'माँ', theme: 'family' },
  { id: 'father', en: 'Father', hi: 'पिता', theme: 'family' },
  { id: 'brother', en: 'Brother', hi: 'भाई', theme: 'family' },
  { id: 'sister', en: 'Sister', hi: 'बहन', theme: 'family' },
  { id: 'baby', en: 'Baby', hi: 'बच्चा', theme: 'family' },
  { id: 'family', en: 'Family', hi: 'परिवार', theme: 'family' },
  { id: 'home', en: 'Home', hi: 'घर', theme: 'family' },
  { id: 'love', en: 'Love', hi: 'प्यार', theme: 'family' },
  { id: 'eat', en: 'Eat', hi: 'खाना', theme: 'food' },
  { id: 'drink', en: 'Drink', hi: 'पीना', theme: 'food' },
  { id: 'water', en: 'Water', hi: 'पानी', theme: 'food' },
  { id: 'milk', en: 'Milk', hi: 'दूध', theme: 'food' },
  { id: 'hungry', en: 'Hungry', hi: 'भूखा', theme: 'food' },
  { id: 'more', en: 'More', hi: 'और', theme: 'food' },
  { id: 'finished', en: 'Finished', hi: 'खत्म', theme: 'food' },
  { id: 'fruit', en: 'Fruit', hi: 'फल', theme: 'food' },
  { id: 'sleep', en: 'Sleep', hi: 'सोना', theme: 'daily' },
  { id: 'bath', en: 'Bath', hi: 'नहाना', theme: 'daily' },
  { id: 'school', en: 'School', hi: 'स्कूल', theme: 'daily' },
  { id: 'play', en: 'Play', hi: 'खेलना', theme: 'daily' },
  { id: 'come', en: 'Come', hi: 'आओ', theme: 'daily' },
  { id: 'go', en: 'Go', hi: 'जाओ', theme: 'daily' },
  { id: 'yes', en: 'Yes', hi: 'हाँ', theme: 'daily' },
  { id: 'no', en: 'No', hi: 'नहीं', theme: 'daily' },
  { id: 'thank-you', en: 'Thank you', hi: 'धन्यवाद', theme: 'daily' },
];

export const THEMES: Record<Sign['theme'], { en: string; hi: string }> = {
  family: { en: 'Family', hi: 'परिवार' },
  food: { en: 'Food', hi: 'खाना' },
  daily: { en: 'Daily routine', hi: 'दिनचर्या' },
};
