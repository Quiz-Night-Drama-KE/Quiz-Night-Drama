import "server-only";

import { connection } from "next/server";
import { getHost, type Host } from "@/lib/auth/host";
import { type BankFilters, matchesDifficulty } from "@/lib/bank/filters";
import { type Row, lastUses, toItem } from "./libraryData/libraryItems";
import { applyFilters, LIGHT_COLUMNS, newestFirst, NIGHT_COLUMNS, ROW_COLUMNS } from "./libraryData/libraryQuery";
import type { LibraryPage } from "./types";

export const LIBRARY_PAGE_SIZE = 20;

/** Most questions considered when filtering by measured difficulty (it can't be done in the database). */
const DIFFICULTY_SCAN_LIMIT = 5000;

const emptyPage = (): LibraryPage => ({ items: [], total: 0, page: 1, pageCount: 1 });

/** The ids on the requested page when the difficulty filter is on; the rest of the filters are applied by the database. */
async function difficultyIds(host: Host, filters: BankFilters): Promise<string[]> {
  const { data, error } = await newestFirst(applyFilters(host.supabase.from("questions").select(LIGHT_COLUMNS), host, filters)).limit(DIFFICULTY_SCAN_LIMIT);
  if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
  return ((data ?? []) as unknown as { id: string; times_played: number; times_correct: number }[])
    .filter((row) => matchesDifficulty(filters.difficulty, row.times_played, row.times_correct))
    .map((row) => row.id);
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

/** The most questions "Select all" picks at once; bulk actions take the same number. */
export const MAX_SELECT_ALL = 5000;

/** PostgREST returns at most 1,000 rows a request, so the ids are read a page at a time. */
const ID_PAGE = 1000;

/** Every question matching the filters (up to {@link MAX_SELECT_ALL}), newest first, for "Select all". */
export async function listLibraryQuestionIds(host: Host, filters: BankFilters): Promise<string[]> {
  if (filters.difficulty) return (await difficultyIds(host, filters)).slice(0, MAX_SELECT_ALL);
  const ids: string[] = [];
  for (let from = 0; from < MAX_SELECT_ALL; from += ID_PAGE) {
    const { data, error } = await newestFirst(applyFilters(host.supabase.from("questions").select(`id, ${NIGHT_COLUMNS}`), host, filters)).range(from, from + ID_PAGE - 1);
    if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
    const rows = (data ?? []) as unknown as { id: string }[];
    ids.push(...rows.map((row) => row.id));
    if (rows.length < ID_PAGE) break;
  }
  return ids;
}
