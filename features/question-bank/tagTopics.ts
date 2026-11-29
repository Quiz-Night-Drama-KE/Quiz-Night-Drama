import "server-only";

import { askForJson } from "@/lib/ai/client";
import {
  freshnessByIndex,
  freshnessPrompt,
  freshnessSchema,
} from "@/lib/ai/freshness";
import {
  cleanTopic,
  TOPIC_BATCH,
  topicPrompt,
  topicTagsSchema,
} from "@/lib/ai/topicPrompt";
import { withAiAllowance } from "@/lib/ai/usage";
import type { Host } from "@/lib/auth/host";
import { COLUMNS, forAi, saveFreshness, type Row } from "./taggingShared";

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
  const { data } = await untaggedQuery.order("created_at", { ascending: false }).limit(TOPIC_BATCH);
  const untagged = (data ?? []) as unknown as Row[];
  if (!untagged.length) return { tagged: 0, flagged: 0 };

  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(
      topicTagsSchema,
      topicPrompt(untagged.map(forAi)),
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
