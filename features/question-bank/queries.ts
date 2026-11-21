import "server-only";

import { connection } from "next/server";
import { readTimelessRewrite } from "@/lib/ai/freshness";
import { getHost, type Host } from "@/lib/auth/host";
import type { Json } from "@/lib/database.types";
import { type BankFilters, likePattern, matchesDifficulty, wordsFilter } from "@/lib/bank/filters";
import { measuredDifficulty } from "@/lib/questions/difficulty";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import type { QuestionType } from "@/lib/questions/types";
import type { LibraryItem, LibraryPage } from "./types";

export const LIBRARY_PAGE_SIZE = 20;

/** Most questions considered when filtering by measured difficulty (it can't be done in the database). */
const DIFFICULTY_SCAN_LIMIT = 5000;

const NIGHT_COLUMNS = "nights!questions_night_id_fkey!inner(title, night_date, venue, status, imported)";
const ROW_COLUMNS = `id, night_id, type, text, body, options, answer, topic, times_played, times_correct, is_time_sensitive, freshness_reason, timeless_rewrite, archived_at, type_changed_at, ${NIGHT_COLUMNS}`;
const LIGHT_COLUMNS = `id, times_played, times_correct, ${NIGHT_COLUMNS}`;

type Row = {
  id: string;
  night_id: string;
  type: string;
  text: string;
  body: string | null;
  options: Json | null;
  answer: Json;
  topic: string | null;
  times_played: number;
  times_correct: number;
  is_time_sensitive: boolean | null;
  freshness_reason: string | null;
  timeless_rewrite: Json | null;
  archived_at: string | null;
  type_changed_at: string | null;
  nights: { title: string; night_date: string | null; venue: string | null; status: string; imported: boolean } | null;
};

type FilterApi = {
  eq: (column: string, value: string | boolean) => FilterApi;
  neq: (column: string, value: string) => FilterApi;
  ilike: (column: string, pattern: string) => FilterApi;
  or: (filter: string, options?: { referencedTable: string }) => FilterApi;
  is: (column: string, value: null) => FilterApi;
  not: (column: string, operator: string, value: null) => FilterApi;
};

/** The organization's past, approved questions from played or imported quizzes that match the filters. */
function applyFilters<Query>(query: Query, host: Host, filters: BankFilters): Query {
  let filtered = (query as unknown as FilterApi)
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .eq("status", "approved")
    // Each question once: copies reused into later nights point back to their original.
    .is("copied_from", null)
    .or("status.eq.played,imported.eq.true", { referencedTable: "nights" });
  // Archived questions are hidden unless the host asks for them.
  filtered = filters.archived ? filtered.not("archived_at", "is", null) : filtered.is("archived_at", null);
  if (filters.topic) filtered = filtered.ilike("topic", likePattern(filters.topic));
  if (filters.keyword) filtered = filtered.or(wordsFilter(filters.keyword));
  if (filters.type) filtered = filtered.eq("type", filters.type);
  if (filters.outOfDate) filtered = filtered.eq("is_time_sensitive", true);
  return filtered as unknown as Query;
}

const emptyPage = (): LibraryPage => ({ items: [], total: 0, page: 1, pageCount: 1 });

type Ordered = { order: (column: string, options?: { ascending: boolean }) => Ordered };
const newestFirst = <Query>(query: Query): Query => (query as unknown as Ordered).order("created_at", { ascending: false }).order("id") as unknown as Query;

/** When and where each of these questions was last asked. */
async function lastUses(host: Host, ids: string[]): Promise<Map<string, { on: string; venue: string | null }>> {
  const last = new Map<string, { on: string; venue: string | null }>();
  if (!ids.length) return last;
  const { data } = await host.supabase
    .from("question_uses")
    .select("question_id, used_on, nights!question_uses_night_id_fkey(venue)")
    .in("question_id", ids);
  for (const use of (data ?? []) as unknown as { question_id: string; used_on: string; nights: { venue: string | null } | null }[]) {
    if ((last.get(use.question_id)?.on ?? "") < use.used_on) last.set(use.question_id, { on: use.used_on, venue: use.nights?.venue ?? null });
  }
  return last;
}

/** The ids on the requested page when the difficulty filter is on; the rest of the filters are applied by the database. */
async function difficultyIds(host: Host, filters: BankFilters): Promise<string[]> {
  const { data, error } = await newestFirst(applyFilters(host.supabase.from("questions").select(LIGHT_COLUMNS), host, filters)).limit(DIFFICULTY_SCAN_LIMIT);
  if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
  return ((data ?? []) as unknown as { id: string; times_played: number; times_correct: number }[])
    .filter((row) => matchesDifficulty(filters.difficulty, row.times_played, row.times_correct))
    .map((row) => row.id);
}

function toItem(row: Row, last: Map<string, { on: string; venue: string | null }>): LibraryItem[] {
  const question = fromQuestionColumns(row);
  if (!question || question.type === "info") return [];
  const use = last.get(row.id);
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
      difficulty: measuredDifficulty(row.times_played, row.times_correct)?.level ?? null,
      lastUsedOn: use?.on ?? row.nights?.night_date ?? null,
      lastUsedVenue: use ? use.venue : (row.nights?.venue ?? null),
      outOfDate: row.is_time_sensitive ? (row.freshness_reason ?? "The answer may have changed since this was written.") : null,
      archivedAt: row.archived_at,
      typeChangedAt: row.type_changed_at,
      canDelete: !row.nights || (row.nights.status !== "played" && !row.nights.imported),
      question,
      timesPlayed: row.times_played,
      percentCorrect: row.times_played ? Math.round((row.times_correct / row.times_played) * 100) : null,
      rewrite: row.is_time_sensitive ? readTimelessRewrite(row.timeless_rewrite) : null,
    },
  ];
}

/**
 * One page of the organization's past questions, newest first, with the total for the filters.
 * Questions that can't be read are left out, so a bad row never breaks the page.
 */
export async function listLibraryQuestions(filters: BankFilters, requestedPage: number): Promise<LibraryPage> {
  await connection();
  const host = await getHost();
  if (!host) return emptyPage();

  let total: number;
  let pageIds: string[] | null = null;
  let allIds: string[] = [];
  if (filters.difficulty) {
    allIds = await difficultyIds(host, filters);
    total = allIds.length;
  } else {
    const { count, error } = await applyFilters(host.supabase.from("questions").select(`id, ${NIGHT_COLUMNS}`, { count: "exact", head: true }), host, filters);
    if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
    total = count ?? 0;
  }
  if (!total) return emptyPage();

  const pageCount = Math.ceil(total / LIBRARY_PAGE_SIZE);
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const from = (page - 1) * LIBRARY_PAGE_SIZE;
  if (filters.difficulty) pageIds = allIds.slice(from, from + LIBRARY_PAGE_SIZE);

  let query = host.supabase.from("questions").select(ROW_COLUMNS);
  query = pageIds ? query.in("id", pageIds) : newestFirst(applyFilters(query, host, filters)).range(from, from + LIBRARY_PAGE_SIZE - 1);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
  let rows = (data ?? []) as unknown as Row[];
  if (pageIds) {
    const position = new Map(pageIds.map((rowId, index) => [rowId, index]));
    rows = [...rows].sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0));
  }
  const last = await lastUses(host, rows.map((row) => row.id));
  return { items: rows.flatMap((row) => toItem(row, last)), total, page, pageCount };
}
