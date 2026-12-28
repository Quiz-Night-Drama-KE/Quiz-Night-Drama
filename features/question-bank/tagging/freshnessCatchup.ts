import "server-only";

import { askForJson } from "@/lib/ai/client";
import {
  FRESHNESS_BATCH,
  freshnessByIndex,
  freshnessPrompt,
  freshnessSchema,
} from "@/lib/ai/freshness";
import { withAiAllowance } from "@/lib/ai/usage";
import type { Host } from "@/lib/auth/host";
import { COLUMNS, forAi, saveFreshness, type Row } from "./taggingShared";
import { tagAllUntagged } from "./tagTopics";

export async function countUnchecked(host: Host): Promise<number> {
  const { count } = await host.supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .eq("org_id", host.orgId)
    .not("topic", "is", null)
    .is("freshness_checked_at", null);
  return count ?? 0;
}

export async function checkFreshness(
  host: Host,
): Promise<{ checked: number; flagged: number } | { error: string }> {
  const { data } = await host.supabase
    .from("questions")
    .select(COLUMNS)
    .eq("org_id", host.orgId)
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

const catchingUp = new Set<string>();

const MAX_FRESHNESS_BATCHES = 4;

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
