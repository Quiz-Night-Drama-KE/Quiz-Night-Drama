"use server";

import { after } from "next/server";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { selectAllPages } from "@/lib/supabase/selectAllPages";
import { catchUpQuestions, countUnchecked } from "./topicTagging";
import type { BankOverview } from "../types";

/** The organization's topics (with how many past questions each) and how many still have no topic. */
export async function getBankOverview(): Promise<
  BankOverview | { error: string }
> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const [{ data: topicCounts, error: topicsError }, { count: untagged }, nights, unchecked] =
    await Promise.all([
      // Grouped in the database: no need to read every question to find the topics.
      host.supabase.rpc("question_topic_counts", { topics_org_id: host.orgId }),
      host.supabase
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("org_id", host.orgId)
        .neq("type", "info")
        .is("archived_at", null)
        .is("topic", null),
      selectAllPages((from, to) =>
        host.supabase
          .from("nights")
          .select("venue, night_date")
          .eq("org_id", host.orgId)
          .or("status.eq.played,imported.eq.true")
          .order("id")
          .range(from, to),
      ),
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
  if (topicsError) return { error: "Couldn't load your topics. Try again." };
  // Leftovers (questions from before sorting worked, or past a batch limit) are sorted in the background.
  if ((untagged ?? 0) > 0 || unchecked > 0) after(() => catchUpQuestions(host));
  return {
    topics: (topicCounts ?? []).map((row) => ({ name: row.name, count: row.question_count })).sort((a, b) => a.name.localeCompare(b.name)),
    untagged: untagged ?? 0,
    unchecked,
    venues: [...venues.values()].sort((a, b) => a.localeCompare(b)),
    hasNoVenue: (nights ?? []).some((night) => !night.venue?.trim()),
    years,
  };
}
