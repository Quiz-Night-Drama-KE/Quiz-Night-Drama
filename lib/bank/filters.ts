import { categoryFor } from "./categories";
import { z } from "zod";
import { type Difficulty, measuredDifficulty } from "@/lib/questions/difficulty";
import { QUESTION_TYPES } from "@/lib/questions/types";

export const bankFiltersSchema = z.object({
  topic: z.string().trim().max(80).optional(),
  keyword: z.string().trim().max(80).optional(),
  type: z.enum(QUESTION_TYPES).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "unmeasured"]).optional(),
  /** A past venue's name, or NO_VENUE for imported quizzes that have none. */
  venue: z.string().trim().max(120).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  /** Only questions AI flagged as possibly out of date (the Questions page). */
  outOfDate: z.boolean().optional(),
  /** The Questions page lists archived questions instead of live ones. */
  archived: z.boolean().optional(),
  /** The Questions page's order; newest first when left out. */
  sort: z.enum(["most-asked", "least-asked", "hardest", "az"]).optional(),
});

/** The venue filter value for past quizzes with no venue (most imports). */
export const NO_VENUE = "__none__";

/** Rounds like "General Knowledge" mix topics; any other round only takes questions on its own topic. */
export function isMixedTopic(topic: string): boolean {
  return /general|mixed|potluck|miscellaneous|anything|random|^gk$/i.test(topic.trim());
}

/** Whether a past night matches the venue and date filters. */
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

/**
 * A PostgREST `or` filter for a round's topic: questions whose topic contains it ("History" finds
 * "Kenyan History"), plus its broad category, so a "Kenyan Music" round finds Entertainment questions.
 */
export function topicFilter(topic: string): string {
  const quote = (text: string) => `"${text.replaceAll(/["\\]/g, String.raw`\$&`)}"`;
  const parts = [`topic.ilike.${quote(`%${likePattern(topic)}%`)}`];
  const category = categoryFor(topic);
  if (category && category.toLowerCase() !== topic.trim().toLowerCase()) parts.push(`topic.eq.${quote(category)}`);
  return parts.join(",");
}
