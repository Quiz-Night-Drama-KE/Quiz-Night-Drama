import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import type { Database } from "@/lib/database.types";
import type { VenueOption } from "@/lib/venues/options";
import { type NightReadiness, nightReadiness } from "@/lib/nights/readiness";
import { NO_VENUE, PAST_PAGE_SIZE, type NightFilterState } from "./list/nightsParams";

export type Night = Pick<Database["public"]["Tables"]["nights"]["Row"], "id" | "title" | "venue" | "night_date" | "status"> & {
  imported?: boolean;
  /** Only loaded for drafts, for the card's progress label. */
  readiness?: NightReadiness;
  /** Only loaded for past quizzes. */
  questionCount?: number;
  /** Past quizzes with recorded results: the share of answers that were right. */
  percentCorrect?: number | null;
};

const NIGHT_COLUMNS = "id, title, venue, night_date, status";

export type PastNightsPage = { items: Night[]; total: number; page: number; pageCount: number };

const EMPTY_PAST: PastNightsPage = { items: [], total: 0, page: 1, pageCount: 1 };

/**
 * One page of played nights run in the app, newest first, matching the search and filters. Imported
 * quizzes aren't nights the host ran: their questions live in the Questions library only. Question
 * counts and the share of answers right are summed in the database (`past_night_summaries`), and the
 * database returns only this page. A page past the end falls back to the last one.
 */
export async function listPastNights(filters: NightFilterState, requestedPage: number): Promise<PastNightsPage> {
  await connection();
  const host = await getHost();
  if (!host) return EMPTY_PAST;
  const load = async (page: number) => {
    const { data, error } = await host.supabase.rpc("past_night_summaries", {
      summary_org_id: host.orgId,
      search_text: filters.query.trim() || null,
      venue_name: filters.venue && filters.venue !== NO_VENUE ? filters.venue : null,
      without_venue: filters.venue === NO_VENUE,
      from_date: filters.dates.from ?? null,
      to_date: filters.dates.to ?? null,
      page_limit: PAST_PAGE_SIZE,
      page_offset: (page - 1) * PAST_PAGE_SIZE,
    });
    if (error) throw new Error(`Couldn't load past nights: ${error.message}`);
    return data ?? [];
  };
  let page = Math.max(1, requestedPage);
  let rows = await load(page);
  if (!rows.length && page > 1) {
    // Past the last page (a stale link, or nights were removed): show the first page instead.
    page = 1;
    rows = await load(page);
  }
  const total = rows[0]?.total_count ?? 0;
  const items = rows.map((row): Night => ({
    id: row.id,
    title: row.title,
    venue: row.venue,
    night_date: row.night_date,
    status: row.status as Night["status"],
    imported: false,
    questionCount: row.question_count,
    percentCorrect: row.times_played ? Math.round((row.times_correct / row.times_played) * 100) : null,
  }));
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / PAST_PAGE_SIZE)) };
}

/** The years that have played nights, newest first, for the date filter's one-tap years. */
export async function listPastNightYears(): Promise<string[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const [{ data: oldest }, { data: newest }] = await Promise.all([
    host.supabase.from("nights").select("night_date").eq("org_id", host.orgId).eq("status", "played").eq("imported", false).order("night_date").limit(1).maybeSingle(),
    host.supabase.from("nights").select("night_date").eq("org_id", host.orgId).eq("status", "played").eq("imported", false).order("night_date", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (!oldest || !newest) return [];
  const years: string[] = [];
  for (let year = Number(newest.night_date.slice(0, 4)); year >= Number(oldest.night_date.slice(0, 4)); year--) years.push(String(year));
  return years;
}

/** Nights still being planned, plus the one live right now, soonest first, with how close each is to going live. */
export async function listDraftNights(): Promise<Night[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data, error } = await host.supabase
    .from("nights")
    .select(`${NIGHT_COLUMNS}, rounds!rounds_night_id_fkey(id, planned_count), questions!questions_night_id_fkey(round_id, status)`)
    .eq("org_id", host.orgId)
    .in("status", ["draft", "live"])
    .order("night_date", { ascending: true });
  if (error) throw new Error(`Couldn't load your drafts: ${error.message}`);
  return data.map(({ rounds, questions, ...night }) => {
    const progress = rounds.map((round) => ({
      plannedCount: round.planned_count,
      questionCount: questions.filter((question) => question.round_id === round.id).length,
    }));
    const pendingCount = questions.filter((question) => question.status === "pending").length;
    return { ...night, readiness: nightReadiness(progress, pendingCount) };
  });
}

/** The organization's saved venues, for the venue picker in the night form. */
export async function listVenues(): Promise<VenueOption[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase.from("venues").select("name").eq("org_id", host.orgId).order("name");
  return data ?? [];
}

/** Every topic the organization has used for a round, so a topic created once is offered from then on. */
export async function listTopics(): Promise<string[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase.rpc("round_topics", { topics_org_id: host.orgId });
  return (data ?? []).map((row) => row.topic);
}
