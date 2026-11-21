import "server-only";

import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import type { Database } from "@/lib/database.types";
import { type NightReadiness, nightReadiness } from "@/lib/nights/readiness";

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

/** Past quizzes, newest first. RLS limits these to the signed-in host's own nights. */
export async function listPlayedNights(): Promise<Night[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data, error } = await host.supabase
    .from("nights")
    .select(`${NIGHT_COLUMNS}, imported, questions!questions_night_id_fkey(times_played, times_correct)`)
    .eq("org_id", host.orgId)
    .eq("status", "played")
    .order("night_date", { ascending: false });
  if (error) throw new Error(`Couldn't load past quizzes: ${error.message}`);
  return data.map(({ questions, ...night }) => {
    const played = questions.reduce((sum, question) => sum + question.times_played, 0);
    const correct = questions.reduce((sum, question) => sum + question.times_correct, 0);
    return { ...night, questionCount: questions.length, percentCorrect: played ? Math.round((correct / played) * 100) : null };
  });
}

/** Nights still being planned, soonest first, with how close each is to going live. */
export async function listDraftNights(): Promise<Night[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data, error } = await host.supabase
    .from("nights")
    .select(`${NIGHT_COLUMNS}, rounds!rounds_night_id_fkey(id, planned_count), questions!questions_night_id_fkey(round_id, status)`)
    .eq("org_id", host.orgId)
    .eq("status", "draft")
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

/** Venues the host has used before, for suggestions in the new-night form. */
export async function listVenues(): Promise<string[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase.from("nights").select("venue").eq("org_id", host.orgId);
  const venues = (data ?? []).map((night) => night.venue).filter((venue): venue is string => !!venue);
  return [...new Set(venues)].sort((a, b) => a.localeCompare(b));
}

/** Every topic the organization has used for a round, so a topic created once is offered from then on. */
export async function listTopics(): Promise<string[]> {
  await connection();
  const host = await getHost();
  if (!host) return [];
  const { data } = await host.supabase.from("rounds").select("topic").eq("org_id", host.orgId);
  return [...new Set((data ?? []).map((round) => round.topic))];
}

/** Whether the organization has any night at all (draft, played or imported); none means it's just starting out. */
export async function hasAnyNights(): Promise<boolean> {
  await connection();
  const host = await getHost();
  if (!host) return false;
  const { count, error } = await host.supabase.from("nights").select("id", { count: "exact", head: true }).eq("org_id", host.orgId);
  if (error) throw new Error(`Couldn't load your nights: ${error.message}`);
  return (count ?? 0) > 0;
}
