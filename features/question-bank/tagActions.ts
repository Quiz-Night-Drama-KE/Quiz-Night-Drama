"use server";

import { revalidatePath } from "next/cache";
import { SIGNED_OUT } from "@/features/night-plan/actionHelpers";
import { getHost } from "@/lib/auth/host";
import { tagUntagged } from "./topicTagging";

/** "Sort past questions into topics": one batch at a time, so the host sees progress. */
export async function tagQuestionTopics(): Promise<{ tagged?: number; error?: string }> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const result = await tagUntagged(host);
  revalidatePath("/library", "layout");
  return result;
}
