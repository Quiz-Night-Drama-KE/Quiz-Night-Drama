import "server-only";

import { askForJson } from "@/lib/ai/client";
import { cleanTopic, TOPIC_BATCH, topicPrompt, topicTagsSchema } from "@/lib/ai/topicPrompt";
import { withAiAllowance } from "@/lib/ai/usage";
import type { Host } from "@/lib/auth/host";

/** Sorts up to TOPIC_BATCH questions with no topic into topics, optionally only one night's. Returns how many it tagged. */
export async function tagUntagged(host: Host, nightId?: string): Promise<{ tagged: number } | { error: string }> {
  let untaggedQuery = host.supabase.from("questions").select("id, text").eq("org_id", host.orgId).neq("type", "info").is("topic", null);
  if (nightId) untaggedQuery = untaggedQuery.eq("night_id", nightId);
  const [{ data: untagged }, { data: tagged }] = await Promise.all([
    untaggedQuery.order("created_at", { ascending: false }).limit(TOPIC_BATCH),
    host.supabase.from("questions").select("topic").eq("org_id", host.orgId).not("topic", "is", null).limit(5000),
  ]);
  if (!untagged?.length) return { tagged: 0 };
  const existing = [...new Set((tagged ?? []).flatMap((row) => (row.topic ? [row.topic.trim()] : [])))].slice(0, 80);

  const result = await withAiAllowance(host, host.orgId, "tag_topics", () =>
    askForJson(topicTagsSchema, topicPrompt(untagged.map((row) => row.text), existing), "fast"),
  );
  if ("error" in result) return { error: result.error };

  // One update per topic rather than per question.
  const byTopic = new Map<string, string[]>();
  for (const { n, topic } of result.data.results) {
    const row = untagged.at(n - 1);
    const name = cleanTopic(topic);
    if (row && name) byTopic.set(name, [...(byTopic.get(name) ?? []), row.id]);
  }
  let count = 0;
  for (const [topic, ids] of byTopic) {
    const { error } = await host.supabase.from("questions").update({ topic }).in("id", ids).is("topic", null);
    if (!error) count += ids.length;
  }
  return { tagged: count };
}
