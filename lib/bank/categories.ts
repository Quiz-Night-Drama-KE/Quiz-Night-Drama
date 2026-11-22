/**
 * The broad categories AI sorts every question into. Few and wide on purpose, so near-duplicates
 * ("Kenyan History" vs "Kenyan Politics") can't creep in. Rounds can still have any name.
 */
export const QUESTION_CATEGORIES = [
  "History & Politics",
  "Geography",
  "Entertainment",
  "Sports",
  "Science & Tech",
  "Food & Drink",
  "Language",
  "Business",
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

/** Words in a round's name that place it in a category, checked in this order. */
const CATEGORY_WORDS: [QuestionCategory, RegExp][] = [
  ["Sports", /sport|football|soccer|athlet|rugby|cricket|olympic|marathon|boxing|tennis|f1|formula/i],
  ["Entertainment", /music|song|film|movie|cinema|tv|television|celeb|pop culture|showbiz|entertain|gossip|nollywood|bongo|art|book|literature|theatre/i],
  ["History & Politics", /histor|politic|president|government|independence|leader|parliament|election|war/i],
  ["Geography", /geograph|countr|capital|cit(y|ies)|map|place|travel|landmark|county|counties|continent/i],
  ["Science & Tech", /science|tech|computer|internet|space|animal|nature|wildlife|biolog|chemist|physic|math|health|body|medic/i],
  ["Food & Drink", /food|drink|cuisine|cook|dish|beer|wine|coffee|tea\b/i],
  ["Language", /sheng|swahili|kiswahili|language|word|spell|proverb|saying|vocab/i],
  ["Business", /business|brand|compan|money|econom|finance|advert|market/i],
];

/** The category a topic or round name belongs to, or null when it doesn't suggest one (e.g. "General Knowledge"). */
export function categoryFor(topic: string): QuestionCategory | null {
  const name = topic.trim();
  const exact = QUESTION_CATEGORIES.find((category) => category.toLowerCase() === name.toLowerCase());
  if (exact) return exact;
  return CATEGORY_WORDS.find(([, words]) => words.test(name))?.[0] ?? null;
}
