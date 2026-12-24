import "server-only";

import type { Host } from "@/lib/auth/host";
import { type BankFilters, type LibrarySort, likePattern, wordsFilter } from "@/lib/bank/filters";

export const NIGHT_COLUMNS = "nights!questions_night_id_fkey(title, night_date, venue, status, imported)";
export const ROW_COLUMNS = `id, night_id, type, text, body, options, answer, topic, times_played, times_correct, is_time_sensitive, freshness_reason, timeless_rewrite, archived_at, type_changed_at, ${NIGHT_COLUMNS}`;
export const LIGHT_COLUMNS = `id, times_played, times_correct, ${NIGHT_COLUMNS}`;

type FilterApi = {
  eq: (column: string, value: string | boolean) => FilterApi;
  neq: (column: string, value: string) => FilterApi;
  ilike: (column: string, pattern: string) => FilterApi;
  or: (filter: string, options?: { referencedTable: string }) => FilterApi;
  is: (column: string, value: null) => FilterApi;
  not: (column: string, operator: string, value: null) => FilterApi;
};

/**
 * The organization's library questions that match the filters: every approved original, whether it
 * came from a played or imported quiz, was written in a night still being planned, or was taken out
 * of its round (night_id is then null). Pending questions and AI drafts the host rejected never join.
 */
export function applyFilters<Query>(query: Query, host: Host, filters: BankFilters): Query {
  let filtered = (query as unknown as FilterApi)
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .eq("status", "approved")
    // Each question once: copies reused into later nights point back to their original.
    .is("copied_from", null);
  // Archived questions are hidden unless the host asks for them.
  filtered = filters.archived ? filtered.not("archived_at", "is", null) : filtered.is("archived_at", null);
  if (filters.topic) filtered = filtered.ilike("topic", likePattern(filters.topic));
  if (filters.keyword) filtered = filtered.or(wordsFilter(filters.keyword));
  if (filters.type) filtered = filtered.eq("type", filters.type);
  if (filters.outOfDate) filtered = filtered.eq("is_time_sensitive", true);
  return filtered as unknown as Query;
}

type Ordered = { order: (column: string, options?: { ascending: boolean }) => Ordered };
export const newestFirst = <Query>(query: Query): Query => (query as unknown as Ordered).order("created_at", { ascending: false }).order("id") as unknown as Query;

/** The Questions page's order, in the database. "Hardest" is a share of answers, so it's sorted after reading (see scannedIds). */
export function inOrder<Query>(query: Query, sort: LibrarySort | undefined): Query {
  const ordered = query as unknown as Ordered;
  if (sort === "most-asked") return newestFirst(ordered.order("times_played", { ascending: false }) as unknown as Query);
  if (sort === "least-asked") return newestFirst(ordered.order("times_played", { ascending: true }) as unknown as Query);
  if (sort === "az") return ordered.order("text", { ascending: true }).order("id") as unknown as Query;
  return newestFirst(query);
}
