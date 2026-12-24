import "server-only";

import type { Host } from "@/lib/auth/host";
import type { Json } from "@/lib/database.types";
import {
  type BankFilters,
  matchesDifficulty,
  matchesNight,
  topicFilter,
  wordsFilter,
} from "@/lib/bank/filters";
import { findDuplicate } from "@/lib/import/similarity";
import { measuredDifficulty } from "@/lib/questions/difficulty";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import type { QuestionType } from "@/lib/questions/types";
import { questionsUsedAtVenue } from "@/lib/nights/venueHistory";
import type { BankItem } from "../types";

/** Played or imported questions, and approved originals wherever they sit. */
const isInLibrary = (row: Row): boolean =>
  !row.nights || row.nights.status === "played" || row.nights.imported || row.copied_from === null;

/** How many matching past questions are considered per search (newest first). */
const SEARCH_LIMIT = 250;

type Row = {
  id: string;
  night_id: string | null;
  type: string;
  text: string;
  body: string | null;
  options: Json;
  answer: Json;
  topic: string | null;
  times_played: number;
  times_correct: number;
  copied_from: string | null;
  is_time_sensitive: boolean | null;
  freshness_reason: string | null;
  nights: {
    title: string;
    night_date: string | null;
    venue: string | null;
    status: string;
    imported: boolean;
  } | null;
};

/**
 * The organization's library questions matching the filters: from played or imported quizzes, plus
 * approved originals written in other nights or kept after leaving their round.
 */
async function matchingRows(
  host: Host,
  nightId: string,
  filters: BankFilters,
): Promise<Row[]> {
  let query = host.supabase
    .from("questions")
    .select(
      "id, night_id, type, text, body, options, answer, topic, times_played, times_correct, copied_from, is_time_sensitive, freshness_reason, nights!questions_night_id_fkey(title, night_date, venue, status, imported)",
    )
    .eq("org_id", host.orgId)
    // A null night_id never equals anything, so questions kept outside any night are asked for by name.
    .or(`night_id.is.null,night_id.neq.${nightId}`)
    .neq("type", "info")
    .eq("status", "approved")
    // Archived questions are never offered for new nights.
    .is("archived_at", null);
  // "History" also finds "Kenyan History"; "Kenyan Music" also finds its category, Entertainment.
  if (filters.topic) query = query.or(topicFilter(filters.topic));
  if (filters.keyword) query = query.or(wordsFilter(filters.keyword));
  if (filters.type) query = query.eq("type", filters.type);
  const { data } = await query
    .order("created_at", { ascending: false })
    .limit(SEARCH_LIMIT);
  return ((data ?? []) as unknown as Row[]).filter(
    (row) =>
      isInLibrary(row) &&
      matchesNight(filters, row.nights ?? { venue: null, night_date: null }),
  );
}

/** Past questions that can go in this night: matching the filters and never asked at its venue. */
export async function searchBankQuestions(
  host: Host,
  nightId: string,
  filters: BankFilters,
): Promise<{ items: BankItem[]; nightTexts: string[] }> {
  const [rows, venueUses, { data: nightRows }] = await Promise.all([
    matchingRows(host, nightId, filters),
    questionsUsedAtVenue(host.supabase, nightId),
    host.supabase.from("questions").select("text").eq("night_id", nightId),
  ]);
  // Hide what this venue has heard and what this night already asks, in any round.
  const nightTexts = (nightRows ?? []).map((row) => row.text);
  const venueTexts = [...venueUses.map((use) => use.text), ...nightTexts];
  const candidates = rows.filter(
    (row) =>
      matchesDifficulty(
        filters.difficulty,
        row.times_played,
        row.times_correct,
      ) && !findDuplicate(row.text, venueTexts),
  );

  const ids = candidates.map((row) => row.id);
  const { data: uses } = ids.length
    ? await host.supabase
        .from("question_uses")
        .select("question_id, used_on")
        .in("question_id", ids)
    : { data: [] };
  const lastUsed = new Map<string, string>();
  for (const use of uses ?? []) {
    if ((lastUsed.get(use.question_id) ?? "") < use.used_on)
      lastUsed.set(use.question_id, use.used_on);
  }

  const items = candidates.flatMap((row): BankItem[] => {
    const question = fromQuestionColumns(row);
    if (!question || question.type === "info") return [];
    return [
      {
        id: row.id,
        nightId: row.night_id,
        text: row.text,
        type: row.type as QuestionType,
        answer: describeAnswer(question),
        topic: row.topic,
        fromTitle: row.nights?.title ?? "",
        fromDate: row.nights?.night_date ?? null,
        fromVenue: row.nights?.venue ?? null,
        difficulty:
          measuredDifficulty(row.times_played, row.times_correct)?.level ??
          null,
        lastUsedOn: lastUsed.get(row.id) ?? row.nights?.night_date ?? null,
        outOfDate: row.is_time_sensitive
          ? (row.freshness_reason ??
            "The answer may have changed since this was written.")
          : null,
      },
    ];
  });
  return { items, nightTexts };
}
