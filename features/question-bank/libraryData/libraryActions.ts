"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { shuffled } from "@/lib/actions/revalidate";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { type BankFilters, bankFiltersSchema } from "@/lib/bank/filters";
import { questionSchema } from "@/lib/questions/schema";
import { toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { listLibraryQuestionIds } from "../queries";

import { chunks } from "@/lib/supabase/chunks";
import { bulkIds, CLEARED_FLAG, NOT_FOUND } from "./bulkIds";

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

/** "Mark as up to date" for several questions at once: each was checked and is still right. */
export async function keepLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  let changed = 0;
  for (const chunk of chunks([...new Set(parsed.data)])) {
    const { data, error } = await host.supabase.from("questions").update(CLEARED_FLAG).in("id", chunk).eq("org_id", host.orgId).select("id");
    if (error) {
      if (changed) revalidatePath("/questions");
      return { error: "The questions couldn’t be updated. Try again." };
    }
    changed += data?.length ?? 0;
  }
  if (!changed) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}

/** "Select all": every question matching the Questions page's filters, across all its pages. */
export async function selectAllLibraryQuestions(filters: BankFilters): Promise<{ ids?: string[]; error?: string }> {
  const parsed = bankFiltersSchema.safeParse(filters);
  if (!parsed.success) return { error: "Those filters couldn’t be read. Reload the page and try again." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  try {
    return { ids: await listLibraryQuestionIds(host, parsed.data) };
  } catch {
    return { error: "All the questions couldn’t be selected. Try again." };
  }
}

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

/** Archives several past questions at once, each as {@link archiveLibraryQuestion} would. */
export async function archiveLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  return setArchived(questionIds, new Date().toISOString(), true);
}

/** Restores several archived questions at once. */
export async function restoreLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  return setArchived(questionIds, null, true);
}

async function setArchived(questionIds: string[], archivedAt: string | null, isBulk: boolean): Promise<ActionResult> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  let changed = 0;
  for (const chunk of chunks([...new Set(parsed.data)])) {
    const { data, error } = await host.supabase.from("questions").update({ archived_at: archivedAt }).in("id", chunk).eq("org_id", host.orgId).select("id");
    if (error) {
      if (changed) revalidatePath("/questions");
      return { error: `The ${isBulk ? "questions" : "question"} couldn’t be ${archivedAt ? "archived" : "restored"}. Try again.` };
    }
    changed += data?.length ?? 0;
  }
  if (!changed) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}
