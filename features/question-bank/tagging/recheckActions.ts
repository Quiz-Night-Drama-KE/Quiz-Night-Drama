"use server";

import { revalidatePath } from "next/cache";
import { askForJson } from "@/lib/ai/client";
import { FRESHNESS_BATCH, freshnessByIndex, freshnessPrompt, freshnessSchema } from "@/lib/ai/freshness";
import { withAiAllowance } from "@/lib/ai/usage";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { chunks } from "@/lib/supabase/chunks";
import { bulkIds, NOT_FOUND } from "../libraryData/bulkIds";
import { COLUMNS, forAi, saveFreshness, type Row } from "./taggingShared";

/** Most questions one "Check with AI" looks at (two AI requests), so a big selection can't run for minutes. */
const MAX_RECHECK = FRESHNESS_BATCH * 2;

export type RecheckResult = { checked: number; flagged: number; leftOver: number } | { error: string };

/**
 * "Check with AI": asks AI again whether the chosen questions' answers may have changed since they
 * were asked, even ones checked before, and flags or clears each. Takes the first {@link MAX_RECHECK}.
 */
export async function recheckLibraryQuestions(questionIds: string[]): Promise<RecheckResult> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const unique = [...new Set(parsed.data)];
  const chosen = unique.slice(0, MAX_RECHECK);
  const rows: Row[] = [];
  for (const chunk of chunks(chosen)) {
    const { data, error } = await host.supabase.from("questions").select(COLUMNS).in("id", chunk).eq("org_id", host.orgId).neq("type", "info");
    if (error) return { error: "The questions couldn’t be checked. Try again." };
    rows.push(...((data ?? []) as unknown as Row[]));
  }
  if (!rows.length) return { error: NOT_FOUND };

  let flagged = 0;
  for (let start = 0; start < rows.length; start += FRESHNESS_BATCH) {
    const batch = rows.slice(start, start + FRESHNESS_BATCH);
    const result = await withAiAllowance(host, host.orgId, "tag_topics", () => askForJson(freshnessSchema, freshnessPrompt(batch.map(forAi), new Date()), "fast"));
    if ("error" in result) {
      if (start) revalidatePath("/questions");
      return { error: result.error };
    }
    flagged += await saveFreshness(host, batch, freshnessByIndex(batch.length, result.data.dated));
  }
  revalidatePath("/questions");
  return { checked: rows.length, flagged, leftOver: unique.length - chosen.length };
}
