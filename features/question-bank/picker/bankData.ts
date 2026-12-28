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

const isInLibrary = (row: Row): boolean =>
  !row.nights || row.nights.status === "played" || row.nights.imported || row.copied_from === null;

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
    // fact: In SQL a null night_id never equals or differs from anything, so it needs its own filter.
    .or(`night_id.is.null,night_id.neq.${nightId}`)
    .eq("status", "approved")
    .is("archived_at", null);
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
    if (!question) return [];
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
