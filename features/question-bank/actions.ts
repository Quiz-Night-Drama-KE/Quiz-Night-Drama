"use server";

import { z } from "zod";
import { refresh } from "@/features/night-plan/actionHelpers";
import { id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { bankFiltersSchema, type BankFilters } from "@/lib/bank/filters";
import { searchBankQuestions } from "./bankData";
import type { BankItem, BankOverview } from "./types";

/** The organization's topics (with how many past questions each) and how many still have no topic. */
export async function getBankOverview(): Promise<BankOverview | { error: string }> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const [{ data: tagged }, { count: untagged }, { data: nights }] = await Promise.all([
    host.supabase.from("questions").select("topic").eq("org_id", host.orgId).neq("type", "info").not("topic", "is", null).limit(10000),
    host.supabase.from("questions").select("id", { count: "exact", head: true }).eq("org_id", host.orgId).neq("type", "info").is("topic", null),
    host.supabase.from("nights").select("venue, night_date").eq("org_id", host.orgId).or("status.eq.played,imported.eq.true").limit(5000),
  ]);
  const venues = new Map<string, string>();
  for (const night of nights ?? []) {
    const venue = night.venue?.trim();
    if (venue) venues.set(venue.toLowerCase(), venue);
  }
  const years = [...new Set((nights ?? []).flatMap((night) => (night.night_date ? [night.night_date.slice(0, 4)] : [])))].sort((a, b) => b.localeCompare(a));
  const counts = new Map<string, { name: string; count: number }>();
  for (const { topic } of tagged ?? []) {
    if (!topic) continue;
    const key = topic.trim().toLowerCase();
    const entry = counts.get(key) ?? { name: topic.trim(), count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  return {
    topics: [...counts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    untagged: untagged ?? 0,
    venues: [...venues.values()].sort((a, b) => a.localeCompare(b)),
    hasNoVenue: (nights ?? []).some((night) => !night.venue?.trim()),
    years,
  };
}

/** Past questions matching the filters that may go in this night (never asked at its venue). */
export async function searchBank(nightId: string, filters: BankFilters): Promise<{ items: BankItem[]; nightTexts: string[] } | { error: string }> {
  const parsed = bankFiltersSchema.safeParse(filters);
  if (!id.safeParse(nightId).success || !parsed.success) return { error: "Those filters didn’t work. Try again." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  return searchBankQuestions(host, nightId, parsed.data);
}

/** Copies past questions into a round. The originals stay as they were; the copies start approved. */
export async function addFromBank(nightId: string, roundId: string, questionIds: string[]): Promise<{ error?: string; added?: number }> {
  const ids = z.array(id).min(1).max(21).safeParse(questionIds);
  if (!id.safeParse(nightId).success || !id.safeParse(roundId).success || !ids.success) return { error: "Choose up to 21 questions." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };

  const [{ data: round }, { data: originals }] = await Promise.all([
    host.supabase.from("rounds").select("org_id, planned_count, questions!questions_round_id_night_id_fkey(id)").eq("id", roundId).eq("night_id", nightId).maybeSingle(),
    host.supabase.from("questions").select("id, type, text, body, options, answer, topic, times_played, times_correct").in("id", ids.data),
  ]);
  if (!round || !originals?.length) return { error: "This round couldn’t be found." };
  const have = round.questions.length;
  if (have + originals.length > round.planned_count) {
    return { error: `This round has room for ${Math.max(0, round.planned_count - have)} more. Choose fewer questions.` };
  }
  // Keep the order the host chose.
  const ordered = ids.data.flatMap((questionId) => originals.filter((original) => original.id === questionId));
  const { error } = await host.supabase.from("questions").insert(
    ordered.map((original, index) => ({
      org_id: round.org_id,
      owner_id: host.userId,
      night_id: nightId,
      round_id: roundId,
      position: have + index,
      type: original.type,
      text: original.text,
      body: original.body,
      options: original.options,
      answer: original.answer,
      topic: original.topic,
      // Carry the measured difficulty over, so the host sees how it played before.
      times_played: original.times_played,
      times_correct: original.times_correct,
      status: "approved",
      source: "library",
      copied_from: original.id,
    })),
  );
  if (error) return { error: "The questions couldn’t be added. Try again." };
  refresh(nightId);
  return { added: ordered.length };
}
