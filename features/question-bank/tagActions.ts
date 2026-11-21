"use server";

import { revalidatePath } from "next/cache";
import { SIGNED_OUT } from "@/features/night-plan/actionHelpers";
import { getHost } from "@/lib/auth/host";
import { checkFreshness, tagUntagged } from "./topicTagging";

/** "Sort past questions into topics": one batch at a time, so the host sees progress. */
export async function tagQuestionTopics(): Promise<{
  tagged?: number;
  flagged?: number;
  error?: string;
}> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const result = await tagUntagged(host);
  revalidatePath("/plan", "layout");
  revalidatePath("/questions");
  return result;
}

/** "Check for out-of-date questions": one batch of never-checked questions at a time (1 AI unit each). */
export async function checkOutOfDateQuestions(): Promise<{
  checked?: number;
  flagged?: number;
  error?: string;
}> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const result = await checkFreshness(host);
  revalidatePath("/plan", "layout");
  revalidatePath("/questions");
  return result;
}
