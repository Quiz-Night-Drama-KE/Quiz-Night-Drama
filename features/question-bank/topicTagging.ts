import "server-only";

import { askForJson } from "@/lib/ai/client";
import {
  FRESHNESS_BATCH,
  freshnessByIndex,
  freshnessColumns,
  freshnessPrompt,
  freshnessSchema,
  type Freshness,
  type QuestionForAi,
} from "@/lib/ai/freshness";
import {
  cleanTopic,
  TOPIC_BATCH,
  topicPrompt,
  topicTagsSchema,
} from "@/lib/ai/topicPrompt";
import { withAiAllowance } from "@/lib/ai/usage";
import type { Host } from "@/lib/auth/host";
import type { Json } from "@/lib/database.types";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";

const COLUMNS =
  "id, type, text, body, options, answer, nights!questions_night_id_fkey(night_date)";

type Row = {
  id: string;
  type: string;
  text: string;
  body: string | null;
  options: Json | null;
  answer: Json;
  nights: { night_date: string | null } | null;
};

/** A row as AI sees it: text, answer and the year it was asked. */
export function forAi(row: Row): QuestionForAi {
  const question = fromQuestionColumns(row);
  return {
    text: row.text,
    answer:
      question && question.type !== "info" ? describeAnswer(question) : "",
    year: row.nights?.night_date?.slice(0, 4) ?? null,
  };
}

/** Saves what AI said about each question's freshness: one update for all timeless ones, one per flagged one. */
async function saveFreshness(
  host: Host,
  rows: Row[],
  results: Freshness[],
): Promise<number> {
  const checkedAt = new Date().toISOString();
  const timeless = rows
    .filter((_, index) => !results[index]?.isTimeSensitive)
    .map((row) => row.id);
  let flagged = 0;
  if (timeless.length) {
    await host.supabase
      .from("questions")
      .update(
        freshnessColumns(
          { isTimeSensitive: false, reason: null, rewrite: null },
          checkedAt,
        ),
      )
      .in("id", timeless);
  }
  for (const [index, row] of rows.entries()) {
    const result = results[index];
    if (!result?.isTimeSensitive) continue;
    const { error } = await host.supabase
      .from("questions")
      .update(freshnessColumns(result, checkedAt))
      .eq("id", row.id);
    if (!error) flagged++;
  }
  return flagged;
}

/**
 * Sorts up to TOPIC_BATCH questions with no topic into topics, optionally only one night's, and
 * in the same AI request flags ones that may be out of date. Returns how many it tagged and flagged.
 */
export async function tagUntagged(
  host: Host,
  nightId?: string,
): Promise<{ tagged: number; flagged: number } | { error: string }> {
  let untaggedQuery = host.supabase
    .from("questions")
    .select(COLUMNS)
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .is("topic", null);
  if (nightId) untaggedQuery = untaggedQuery.eq("night_id", nightId);
  const [{ data }, { data: tagged }] = await Promise.all([
    untaggedQuery.order("created_at", { ascending: false }).limit(TOPIC_BATCH),
    host.supabase
      .from("questions")
      .select("topic")
      .eq("org_id", host.orgId)
      .not("topic", "is", null)
      .limit(5000),
  ]);
  const untagged = (data ?? []) as unknown as Row[];
  if (!untagged.length) return { tagged: 0, flagged: 0 };
  const existing = [
    ...new Set(
      (tagged ?? []).flatMap((row) => (row.topic ? [row.topic.trim()] : [])),
    ),
  ].slice(0, 80);

  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(
      topicTagsSchema,
      topicPrompt(untagged.map(forAi), existing),
      "fast",
    ),
  );
  if ("error" in result) return { error: result.error };

  // One update per topic rather than per question.
  const byTopic = new Map<string, string[]>();
  for (const { n, topic } of result.data.results) {
    const row = n >= 1 ? untagged.at(n - 1) : undefined;
    const name = cleanTopic(topic);
    if (row && name) byTopic.set(name, [...(byTopic.get(name) ?? []), row.id]);
  }
  let count = 0;
  for (const [topic, ids] of byTopic) {
    const { error } = await host.supabase
      .from("questions")
      .update({ topic })
      .in("id", ids)
      .is("topic", null);
    if (!error) count += ids.length;
  }
  const flagged = await saveFreshness(
    host,
    untagged,
    freshnessByIndex(untagged.length, result.data.dated),
  );
  return { tagged: count, flagged };
}

/**
 * How many batches one import's background job tags before stopping. Each batch is one AI request
 * (up to 150 questions), so this clears up to 900 at a time and stays under the 10-a-minute AI cap.
 */
export const MAX_TAGGING_BATCHES = 6;

/**
 * Tags every untagged question in the organization, a batch at a time, so a backlog (say, from
 * imports made while tagging was failing) clears with the next import instead of 150 per import.
 */
export async function tagAllUntagged(
  host: Host,
  tagBatch: (host: Host) => ReturnType<typeof tagUntagged> = tagUntagged,
): Promise<{ tagged: number; flagged: number; error?: string }> {
  let tagged = 0;
  let flagged = 0;
  for (let batch = 0; batch < MAX_TAGGING_BATCHES; batch++) {
    const result = await tagBatch(host);
    if ("error" in result) return { tagged, flagged, error: result.error };
    tagged += result.tagged;
    flagged += result.flagged;
    if (result.tagged < TOPIC_BATCH) break;
  }
  return { tagged, flagged };
}

/** How many of the organization's questions have never been checked for staleness. */
export async function countUnchecked(host: Host): Promise<number> {
  const { count } = await host.supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .not("topic", "is", null)
    .is("freshness_checked_at", null);
  return count ?? 0;
}

/**
 * Backfill: checks up to FRESHNESS_BATCH tagged questions that were never checked for staleness
 * (one AI request). Untagged ones are left for tagUntagged, which checks them at no extra cost.
 */
export async function checkFreshness(
  host: Host,
): Promise<{ checked: number; flagged: number } | { error: string }> {
  const { data } = await host.supabase
    .from("questions")
    .select(COLUMNS)
    .eq("org_id", host.orgId)
    .neq("type", "info")
    .not("topic", "is", null)
    .is("freshness_checked_at", null)
    .order("created_at", { ascending: false })
    .limit(FRESHNESS_BATCH);
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return { checked: 0, flagged: 0 };

  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(
      freshnessSchema,
      freshnessPrompt(rows.map(forAi), new Date()),
      "fast",
    ),
  );
  if ("error" in result) return { error: result.error };
  const flagged = await saveFreshness(
    host,
    rows,
    freshnessByIndex(rows.length, result.data.dated),
  );
  return { checked: rows.length, flagged };
}

/** Organizations with a catch-up already running on this server, so page loads don't start a second one. */
const catchingUp = new Set<string>();

/** How many out-of-date check batches one catch-up runs (each is 1 AI request of up to FRESHNESS_BATCH). */
const MAX_FRESHNESS_BATCHES = 4;

/**
 * Sorts untagged questions into topics and checks unchecked ones for out-of-date answers, in the
 * background, so the host never has to start it. Runs after imports and whenever leftovers are seen.
 */
export async function catchUpQuestions(host: Host): Promise<void> {
  if (catchingUp.has(host.orgId)) return;
  catchingUp.add(host.orgId);
  try {
    const tagging = await tagAllUntagged(host);
    if (tagging.error) return console.error("Couldn't sort questions into topics", tagging.error);
    for (let batch = 0; batch < MAX_FRESHNESS_BATCHES; batch++) {
      const checking = await checkFreshness(host);
      if ("error" in checking) return console.error("Couldn't check questions for out-of-date answers", checking.error);
      if (checking.checked < FRESHNESS_BATCH) break;
    }
  } finally {
    catchingUp.delete(host.orgId);
  }
}
