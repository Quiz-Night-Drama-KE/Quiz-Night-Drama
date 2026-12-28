export type Difficulty = "easy" | "medium" | "hard";

export const MIN_ANSWERS_FOR_DIFFICULTY = 3;

export function measuredDifficulty(timesPlayed: number, timesCorrect: number): { level: Difficulty; percentCorrect: number } | null {
  if (timesPlayed < MIN_ANSWERS_FOR_DIFFICULTY) return null;
  const share = timesCorrect / timesPlayed;
  let level: Difficulty = "hard";
  if (share >= 0.7) level = "easy";
  else if (share >= 0.4) level = "medium";
  return { level, percentCorrect: Math.round(share * 100) };
}
