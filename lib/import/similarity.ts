import { normalizeText } from "@/lib/questions/normalize";

const STOP_WORDS = new Set(
  "the a an of in on at to is was which what who whose whom how many much for by and or with from as this that these those it its be are were did does do name s".split(" "),
);

const keywords = (text: string) => new Set(normalizeText(text).split(" ").filter((word) => word.length > 1 && !STOP_WORDS.has(word)));

/** Word overlap between two questions, from 0 (nothing shared) to 1 (the same). */
export function questionSimilarity(a: string, b: string): number {
  if (normalizeText(a) === normalizeText(b)) return 1;
  const wordsA = keywords(a);
  const wordsB = keywords(b);
  if (!wordsA.size || !wordsB.size) return 0;
  let shared = 0;
  wordsA.forEach((word) => {
    if (wordsB.has(word)) shared++;
  });
  return shared / (wordsA.size + wordsB.size - shared);
}

/** design.md, section 5: 0.7 or more counts as a likely duplicate. */
export const DUPLICATE_THRESHOLD = 0.7;

/** The most similar existing question, if it's similar enough to be a likely duplicate. */
export function findDuplicate(text: string, existing: string[]): string | null {
  let best: string | null = null;
  let bestScore = 0;
  for (const candidate of existing) {
    const score = questionSimilarity(text, candidate);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return bestScore >= DUPLICATE_THRESHOLD ? best : null;
}
