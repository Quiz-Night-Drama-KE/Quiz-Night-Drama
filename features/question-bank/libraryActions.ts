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

const IN_HISTORY = "This question is part of a past quiz, so it can’t be deleted. Archive it instead.";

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

/** Saves an edited past question, which may have changed type: its text, answer or options, and topic. */
export async function updateLibraryQuestion(input: UpdateLibraryQuestionInput): Promise<ActionResult> {
  const parsed = updateInput.safeParse(input);
  if (!parsed.success) return { error: "Something in this question isn’t valid. Check each part and try again." };
  let question = parsed.data.question as Question;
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

/** The most questions one bulk archive or restore can change, so a request stays small. */
const MAX_BULK = 100;

const bulkIds = z.array(id).min(1).max(MAX_BULK);

/**
 * Archives a past question: it is no longer offered when picking questions for new nights, but the
 * past quiz it was asked in and its history are kept. It can be restored.
 */
export async function archiveLibraryQuestion(questionId: string): Promise<ActionResult> {
  return setArchived([questionId], new Date().toISOString(), false);
}

/** Restores an archived question so it is offered for new nights again. */
export async function restoreLibraryQuestion(questionId: string): Promise<ActionResult> {
  return setArchived([questionId], null, false);
}

/** Archives several past questions at once (up to 100), each as {@link archiveLibraryQuestion} would. */
export async function archiveLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  return setArchived(questionIds, new Date().toISOString(), true);
}

/** Restores several archived questions at once (up to 100). */
export async function restoreLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  return setArchived(questionIds, null, true);
}

async function setArchived(questionIds: string[], archivedAt: string | null, isBulk: boolean): Promise<ActionResult> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const ids = [...new Set(parsed.data)];
  const { data, error } = await host.supabase.from("questions").update({ archived_at: archivedAt }).in("id", ids).eq("org_id", host.orgId).select("id");
  if (error) return { error: `The ${isBulk ? "questions" : "question"} couldn’t be ${archivedAt ? "archived" : "restored"}. Try again.` };
  if (!data?.length) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}

/**
 * Deletes a question that was never part of a played or imported night (so nothing in any past
 * quiz or history is lost). Anything else has to be archived.
 */
export async function deleteLibraryQuestion(questionId: string): Promise<ActionResult> {
  const parsed = id.safeParse(questionId);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: question, error: lookupError } = await host.supabase
    .from("questions")
    .select("id, nights!questions_night_id_fkey(status, imported)")
    .eq("id", parsed.data)
    .eq("org_id", host.orgId)
    .maybeSingle();
  if (lookupError) return { error: "The question couldn’t be deleted. Try again." };
  if (!question) return { error: NOT_FOUND };
  const night = (Array.isArray(question.nights) ? question.nights[0] : question.nights) as { status: string; imported: boolean } | null;
  const { count: uses } = await host.supabase.from("question_uses").select("question_id", { count: "exact", head: true }).eq("question_id", parsed.data);
  if (night?.status === "played" || night?.imported || uses) return { error: IN_HISTORY };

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
