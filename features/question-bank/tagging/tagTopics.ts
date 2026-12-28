import "server-only";

import { askForJson } from "@/lib/ai/client";
import { freshnessByIndex } from "@/lib/ai/freshness";
import {
  cleanTopic,
  TOPIC_BATCH,
  topicPrompt,
  topicTagsSchema,
} from "@/lib/ai/topicPrompt";
import { withAiAllowance } from "@/lib/ai/usage";
import type { Host } from "@/lib/auth/host";
import { COLUMNS, forAi, saveFreshness, type Row } from "./taggingShared";

export async function tagUntagged(
  host: Host,
  nightId?: string,
): Promise<{ tagged: number; flagged: number } | { error: string }> {
  let untaggedQuery = host.supabase
    .from("questions")
    .select(COLUMNS)
    .eq("org_id", host.orgId)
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

export const MAX_TAGGING_BATCHES = 6;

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
