"use server";

import { after } from "next/server";
import { z } from "zod";
import { refresh } from "@/features/night-plan/actionHelpers";
import { id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { bankFiltersSchema, type BankFilters } from "@/lib/bank/filters";
import { readTimelessRewrite } from "@/lib/ai/freshness";
import type { Json } from "@/lib/database.types";
import { searchBankQuestions } from "./bankData";
import { catchUpQuestions, countUnchecked } from "./topicTagging";
import type { BankItem, BankOverview } from "./types";

/** The organization's topics (with how many past questions each) and how many still have no topic. */
export async function getBankOverview(): Promise<
  BankOverview | { error: string }
> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const [{ data: tagged }, { count: untagged }, { data: nights }, unchecked] =
    await Promise.all([
      host.supabase
        .from("questions")
        .select("topic")
        .eq("org_id", host.orgId)
        .neq("type", "info")
        .is("archived_at", null)
        .not("topic", "is", null)
        .limit(10000),
      host.supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("org_id", host.orgId)
        .neq("type", "info")
        .is("archived_at", null)
        .is("topic", null),
      host.supabase
        .from("nights")
        .select("venue, night_date")
        .eq("org_id", host.orgId)
        .or("status.eq.played,imported.eq.true")
        .limit(5000),
      countUnchecked(host),
    ]);
  const venues = new Map<string, string>();
  for (const night of nights ?? []) {
    const venue = night.venue?.trim();
    if (venue) venues.set(venue.toLowerCase(), venue);
  }
  const years = [
    ...new Set(
      (nights ?? []).flatMap((night) =>
        night.night_date ? [night.night_date.slice(0, 4)] : [],
      ),
    ),
  ].sort((a, b) => b.localeCompare(a));
  const counts = new Map<string, { name: string; count: number }>();
  for (const { topic } of tagged ?? []) {
    if (!topic) continue;
    const key = topic.trim().toLowerCase();
    const entry = counts.get(key) ?? { name: topic.trim(), count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  // Leftovers (questions from before sorting worked, or past a batch limit) are sorted in the background.
  if ((untagged ?? 0) > 0 || unchecked > 0) after(() => catchUpQuestions(host));
  return {
    topics: [...counts.values()].sort((a, b) => a.name.localeCompare(b.name)),
    untagged: untagged ?? 0,
    unchecked,
    venues: [...venues.values()].sort((a, b) => a.localeCompare(b)),
    hasNoVenue: (nights ?? []).some((night) => !night.venue?.trim()),
    years,
  };
}

/** Past questions matching the filters that may go in this night (never asked at its venue). */
export async function searchBank(
  nightId: string,
  filters: BankFilters,
): Promise<{ items: BankItem[]; nightTexts: string[] } | { error: string }> {
  const parsed = bankFiltersSchema.safeParse(filters);
  if (!id.safeParse(nightId).success || !parsed.success)
    return { error: "Those filters didn’t work. Try again." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  return searchBankQuestions(host, nightId, parsed.data);
}

/** Fallback reason when AI flagged a question without saying why. */
const MAY_HAVE_CHANGED = "The answer may have changed since this was written.";

/** The copy's AI note for a question flagged as possibly out of date, shown in review with the suggested rewording. */
function outOfDateCheck(reason: string, rewrite: Json | null) {
  return {
    verdict: "unsure" as const,
    note: `May be out of date: ${reason}`,
    suggest: "",
    by: "checker" as const,
    promptVersion: "freshness-1",
    outOfDate: { reason, rewrite: readTimelessRewrite(rewrite) },
  };
}

/**
 * Copies past questions into a round. The originals stay as they were. The copies start approved,
 * except ones AI flagged as possibly out of date: those wait for the host's review with the reason.
 */
export async function addFromBank(
  nightId: string,
  roundId: string,
  questionIds: string[],
): Promise<{ error?: string; added?: number }> {
  const ids = z.array(id).min(1).max(21).safeParse(questionIds);
  if (
    !id.safeParse(nightId).success ||
    !id.safeParse(roundId).success ||
    !ids.success
  )
    return { error: "Choose up to 21 questions." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };

  const [{ data: round }, { data: originals }] = await Promise.all([
    host.supabase
      .from("rounds")
      .select(
        "org_id, planned_count, questions!questions_round_id_night_id_fkey(id)",
      )
      .eq("id", roundId)
      .eq("night_id", nightId)
      .maybeSingle(),
    host.supabase
      .from("questions")
      .select(
        "id, type, text, body, options, answer, topic, times_played, times_correct, freshness_checked_at, is_time_sensitive, freshness_reason, timeless_rewrite",
      )
      .in("id", ids.data)
      .eq("org_id", host.orgId)
      .is("archived_at", null),
  ]);
  if (!round || !originals?.length)
    return { error: "This round couldn’t be found." };
  const have = round.questions.length;
  if (have + originals.length > round.planned_count) {
    return {
      error: `This round has room for ${Math.max(0, round.planned_count - have)} more. Choose fewer questions.`,
    };
  }
  // Keep the order the host chose.
  const ordered = ids.data.flatMap((questionId) =>
    originals.filter((original) => original.id === questionId),
  );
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
      status: original.is_time_sensitive ? "pending" : "approved",
      source: "library",
      copied_from: original.id,
      freshness_checked_at: original.freshness_checked_at,
      is_time_sensitive: original.is_time_sensitive,
      freshness_reason: original.freshness_reason,
      timeless_rewrite: original.timeless_rewrite,
      ai_check: original.is_time_sensitive
        ? outOfDateCheck(
            original.freshness_reason ?? MAY_HAVE_CHANGED,
            original.timeless_rewrite,
          )
        : null,
    })),
  );
  if (error) return { error: "The questions couldn’t be added. Try again." };
  refresh(nightId);
  return { added: ordered.length };
}
