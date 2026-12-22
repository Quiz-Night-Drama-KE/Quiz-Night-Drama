import "server-only";

import { connection } from "next/server";
import { getHost, type Host } from "@/lib/auth/host";
import { type BankFilters, matchesDifficulty } from "@/lib/bank/filters";
import { type Row, lastUses, toItem } from "./libraryData/libraryItems";
import { applyFilters, inOrder, LIGHT_COLUMNS, NIGHT_COLUMNS, ROW_COLUMNS } from "./libraryData/libraryQuery";
import type { LibraryPage } from "./types";

export const LIBRARY_PAGE_SIZE = 20;

/** Most questions considered when filtering by measured difficulty (it can't be done in the database). */
const DIFFICULTY_SCAN_LIMIT = 5000;

const emptyPage = (): LibraryPage => ({ items: [], total: 0, page: 1, pageCount: 1 });

/** Share of answers that were right; never-played questions sort after every played one. */
const shareRight = (row: { times_played: number; times_correct: number }) => (row.times_played ? row.times_correct / row.times_played : 2);

/** Whether the list has to be read in full and narrowed or ordered here: measured difficulty and "Hardest" are shares of answers, which the database can't filter or sort on. */
const needsScan = (filters: BankFilters) => !!filters.difficulty || filters.sort === "hardest";

/** Every matching id in order, when difficulty or "Hardest" is on; the rest of the filters are applied by the database. */
async function scannedIds(host: Host, filters: BankFilters): Promise<string[]> {
  const { data, error } = await inOrder(applyFilters(host.supabase.from("questions").select(LIGHT_COLUMNS), host, filters), undefined).limit(DIFFICULTY_SCAN_LIMIT);
  if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
  const rows = ((data ?? []) as unknown as { id: string; times_played: number; times_correct: number }[]).filter((row) =>
    matchesDifficulty(filters.difficulty, row.times_played, row.times_correct),
  );
  if (filters.sort === "hardest") rows.sort((a, b) => shareRight(a) - shareRight(b));
  else if (filters.sort === "most-asked") rows.sort((a, b) => b.times_played - a.times_played);
  else if (filters.sort === "least-asked") rows.sort((a, b) => a.times_played - b.times_played);
  return rows.map((row) => row.id);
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
  if (needsScan(filters)) {
    allIds = await scannedIds(host, filters);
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
  if (needsScan(filters)) pageIds = allIds.slice(from, from + LIBRARY_PAGE_SIZE);

  let query = host.supabase.from("questions").select(ROW_COLUMNS);
  query = pageIds ? query.in("id", pageIds) : inOrder(applyFilters(query, host, filters), filters.sort).range(from, from + LIBRARY_PAGE_SIZE - 1);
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
  if (needsScan(filters)) return (await scannedIds(host, filters)).slice(0, MAX_SELECT_ALL);
  const ids: string[] = [];
  for (let from = 0; from < MAX_SELECT_ALL; from += ID_PAGE) {
    const { data, error } = await inOrder(applyFilters(host.supabase.from("questions").select(`id, ${NIGHT_COLUMNS}`), host, filters), filters.sort).range(from, from + ID_PAGE - 1);
    if (error) throw new Error(`Couldn't load your questions: ${error.message}`);
    const rows = (data ?? []) as unknown as { id: string }[];
    ids.push(...rows.map((row) => row.id));
    if (rows.length < ID_PAGE) break;
  }
  return ids;
}

/** How many questions each view of the Questions page holds, for its tabs: all live ones, those that may be out of date, and archived ones. */
export async function countLibraryViews(): Promise<{ all: number; outOfDate: number; archived: number }> {
  await connection();
  const host = await getHost();
  if (!host) return { all: 0, outOfDate: 0, archived: 0 };
  const count = async (filters: BankFilters) => {
    const { count: total } = await applyFilters(host.supabase.from("questions").select(`id, ${NIGHT_COLUMNS}`, { count: "exact", head: true }), host, filters);
    return total ?? 0;
  };
  const [all, outOfDate, archived] = await Promise.all([count({}), count({ outOfDate: true }), count({ archived: true })]);
  return { all, outOfDate, archived };
}
