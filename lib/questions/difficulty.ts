export type Difficulty = "easy" | "medium" | "hard";

/** Answers needed before a difficulty means anything (design.md, section 5). */
export const MIN_ANSWERS_FOR_DIFFICULTY = 3;

/**
 * Difficulty is measured, never guessed: easy when 70% or more got it right,
 * medium from 40% to 70%, hard under 40%. Null until enough teams have answered.
 */
export function measuredDifficulty(timesPlayed: number, timesCorrect: number): { level: Difficulty; percentCorrect: number } | null {
  if (timesPlayed < MIN_ANSWERS_FOR_DIFFICULTY) return null;
  const share = timesCorrect / timesPlayed;
  let level: Difficulty = "hard";
  if (share >= 0.7) level = "easy";
  else if (share >= 0.4) level = "medium";
  return { level, percentCorrect: Math.round(share * 100) };
}
