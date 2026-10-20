import { z } from "zod";
import { type Difficulty, measuredDifficulty } from "@/lib/questions/difficulty";
import { QUESTION_TYPES } from "@/lib/questions/types";

export const bankFiltersSchema = z.object({
  topic: z.string().trim().max(80).optional(),
  keyword: z.string().trim().max(80).optional(),
  type: z.enum(QUESTION_TYPES).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "unmeasured"]).optional(),
});

export type BankFilters = z.infer<typeof bankFiltersSchema>;
export type DifficultyFilter = Difficulty | "unmeasured";

/** Whether a question's measured difficulty matches the filter ("unmeasured" = fewer than 3 answers so far). */
export function matchesDifficulty(filter: DifficultyFilter | undefined, timesPlayed: number, timesCorrect: number): boolean {
  if (!filter) return true;
  const measured = measuredDifficulty(timesPlayed, timesCorrect);
  return filter === "unmeasured" ? measured === null : measured?.level === filter;
}

/** Escapes % _ and \ so text can be used inside an ILIKE pattern. */
export const likePattern = (text: string) => text.replaceAll(/[%_\\]/g, String.raw`\$&`);

/** The answer fields searched as well as the question text (arrays match on any item). */
const ANSWER_FIELDS = ["answer->>value", "answer->>answers", "answer->>items", "answer->>alts"];

/**
 * A PostgREST `or` filter matching the words in the question text or any answer field.
 * Values are quoted so commas and brackets in what the host types can't break the filter.
 */
export function wordsFilter(keyword: string): string {
  const pattern = `%${likePattern(keyword)}%`.replaceAll(/["\\]/g, String.raw`\$&`);
  return ["text", ...ANSWER_FIELDS].map((field) => `${field}.ilike."${pattern}"`).join(",");
}
