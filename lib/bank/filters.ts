import { categoryFor } from "./categories";
import { z } from "zod";
import { type Difficulty, measuredDifficulty } from "@/lib/questions/difficulty";
import { QUESTION_TYPES } from "@/lib/questions/types";

export const bankFiltersSchema = z.object({
  topic: z.string().trim().max(80).optional(),
  keyword: z.string().trim().max(80).optional(),
  type: z.enum(QUESTION_TYPES).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "unmeasured"]).optional(),
  venue: z.string().trim().max(120).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  outOfDate: z.boolean().optional(),
  archived: z.boolean().optional(),
  sort: z.enum(["most-asked", "least-asked", "hardest", "az"]).optional(),
});

export const NO_VENUE = "__none__";

export function isMixedTopic(topic: string): boolean {
  return /general|mixed|potluck|miscellaneous|anything|random|^gk$/i.test(topic.trim());
}

export function matchesNight(filters: Pick<BankFilters, "venue" | "from" | "to">, night: { venue: string | null; night_date: string | null }): boolean {
  if (filters.venue) {
    const venue = night.venue?.trim().toLowerCase() ?? "";
    if (filters.venue === NO_VENUE ? venue !== "" : venue !== filters.venue.trim().toLowerCase()) return false;
  }
  const date = night.night_date ?? "";
  if (filters.from && (!date || date < filters.from)) return false;
  if (filters.to && (!date || date > filters.to)) return false;
  return true;
}

export type BankFilters = z.infer<typeof bankFiltersSchema>;
export type DifficultyFilter = Difficulty | "unmeasured";
export type LibrarySort = NonNullable<BankFilters["sort"]>;

export function matchesDifficulty(filter: DifficultyFilter | undefined, timesPlayed: number, timesCorrect: number): boolean {
  if (!filter) return true;
  const measured = measuredDifficulty(timesPlayed, timesCorrect);
  return filter === "unmeasured" ? measured === null : measured?.level === filter;
}

export const likePattern = (text: string) => text.replaceAll(/[%_\\]/g, String.raw`\$&`);

const ANSWER_FIELDS = ["answer->>value", "answer->>answers", "answer->>items", "answer->>alts"];

export function wordsFilter(keyword: string): string {
  const pattern = `%${likePattern(keyword)}%`.replaceAll(/["\\]/g, String.raw`\$&`);
  return ["text", ...ANSWER_FIELDS].map((field) => `${field}.ilike."${pattern}"`).join(",");
}

export function topicFilter(topic: string): string {
  const quote = (text: string) => `"${text.replaceAll(/["\\]/g, String.raw`\$&`)}"`;
  const parts = [`topic.ilike.${quote(`%${likePattern(topic)}%`)}`];
  const category = categoryFor(topic);
  if (category && category.toLowerCase() !== topic.trim().toLowerCase()) parts.push(`topic.eq.${quote(category)}`);
  return parts.join(",");
}
