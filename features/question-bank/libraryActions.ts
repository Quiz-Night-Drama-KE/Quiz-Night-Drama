"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { shuffled } from "@/features/night-plan/actionHelpers";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { questionSchema } from "@/lib/questions/schema";
import { toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";

const NOT_FOUND = "This question couldn’t be found. Reload the page and try again.";

/** Clears everything about an out-of-date flag, so the question isn't flagged again until it's edited. */
const CLEARED_FLAG = {
  is_time_sensitive: false,
  freshness_reason: null,
  timeless_rewrite: null,
  ai_check: null,
} as const;

const updateInput = z.object({
  questionId: id,
  question: questionSchema,
  topic: z.string().trim().max(80),
  /** The host has seen the out-of-date flag and is fixing it by editing. */
  resolvesFlag: z.boolean().optional(),
});

export type UpdateLibraryQuestionInput = {
  questionId: string;
  question: Question;
  topic: string;
  resolvesFlag?: boolean;
};

/** Saves an edited past question: its text, answer or options, and topic. */
export async function updateLibraryQuestion(input: UpdateLibraryQuestionInput): Promise<ActionResult> {
  const parsed = updateInput.safeParse(input);
  if (!parsed.success) return { error: "Something in this question isn’t valid. Check each part and try again." };
  let question = parsed.data.question as Question;
  if (question.type === "info") return { error: "Info slides can’t be edited here." };
  const problem = findQuestionProblem(question);
  if (problem) return { error: problem };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };

  // The editor lists the correct option first; shuffle so it isn't always option A.
  if (question.type === "button") question = { ...question, options: shuffled(question.options) };
  const { data, error } = await host.supabase
    .from("questions")
    .update({
      ...toQuestionColumns(question),
      topic: parsed.data.topic || null,
      ...(parsed.data.resolvesFlag ? CLEARED_FLAG : {}),
    })
    .eq("id", parsed.data.questionId)
    .eq("org_id", host.orgId)
    .select("id");
  if (error) return { error: "The question couldn’t be saved. Try again." };
  if (!data?.length) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}

/** "Keep": the host checked a possibly out-of-date question and it's still right, so the flag is cleared. */
export async function keepLibraryQuestion(questionId: string): Promise<ActionResult> {
  const parsed = id.safeParse(questionId);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data, error } = await host.supabase
    .from("questions")
    .update(CLEARED_FLAG)
    .eq("id", parsed.data)
    .eq("org_id", host.orgId)
    .select("id");
  if (error) return { error: "The question couldn’t be updated. Try again." };
  if (!data?.length) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}

/**
 * Deletes a past question. It also leaves the past quiz it was asked in, and
 * the history of where it was used goes with it.
 */
export async function deleteLibraryQuestion(questionId: string): Promise<ActionResult> {
  const parsed = id.safeParse(questionId);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { data, error } = await host.supabase
    .from("questions")
    .delete()
    .eq("id", parsed.data)
    .eq("org_id", host.orgId)
    .select("id");
  if (error) return { error: "The question couldn’t be deleted. Try again." };
  if (!data?.length) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}
