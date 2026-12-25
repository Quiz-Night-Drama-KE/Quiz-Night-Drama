"use server";

import { z } from "zod";
import { withSuggestedAnswer } from "@/lib/ai/checkVerdict";
import {
  readTimelessRewrite,
  type TimelessRewrite,
} from "@/lib/ai/freshness";
import { getHost as signedInHost, orgIdOfNight } from "@/lib/auth/host";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { refresh } from "@/lib/actions/revalidate";

export async function approveQuestions(
  nightId: string,
  questionIds: string[],
): Promise<ActionResult> {
  const ids = z.array(id).min(1).safeParse(questionIds);
  if (!ids.success) return { error: "Choose a question to approve." };
  const night = id.safeParse(nightId);
  if (!night.success) return { error: "This quiz night couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase
    .from("questions")
    .update({ status: "approved" })
    .in("id", ids.data)
    .eq("night_id", night.data)
    .eq("status", "pending");
  if (error)
    return { error: "Those questions couldn’t be approved. Try again." };
  refresh(night.data);
  return {};
}

const datedQuestionInput = z.object({ nightId: id, questionId: id });

/** "Keep": the host checked a possibly out-of-date question and it's still right, so it's approved as it is. */
export async function keepDatedQuestion(
  nightId: string,
  questionId: string,
): Promise<ActionResult> {
  const parsed = datedQuestionInput.safeParse({ nightId, questionId });
  if (!parsed.success) return { error: "That question couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const orgId = await orgIdOfNight(host.supabase, parsed.data.nightId);
  if (orgId !== host.orgId)
    return { error: "This quiz night couldn’t be found." };
  const { error } = await host.supabase
    .from("questions")
    .update({ status: "approved" })
    .eq("id", parsed.data.questionId)
    .eq("night_id", parsed.data.nightId)
    .eq("org_id", host.orgId);
  if (error) return { error: "The question couldn’t be approved. Try again." };
  refresh(parsed.data.nightId);
  return {};
}

/** The question reworded as AI suggested; an empty answer keeps the original answer. Null if the answer can't be applied. */
function withRewrite(
  question: Question,
  rewrite: TimelessRewrite,
): Question | null {
  const reworded = { ...question, text: rewrite.question };
  if (!rewrite.answer || reworded.type === "info") return reworded;
  if (reworded.type === "typeanswer")
    return { ...reworded, answer: rewrite.answer, alts: [] };
  return withSuggestedAnswer(reworded, rewrite.answer);
}

/** "Use suggested rewording": replaces the question and answer with AI's timeless version, then approves it. */
export async function applyTimelessRewrite(
  nightId: string,
  questionId: string,
): Promise<ActionResult> {
  const parsed = datedQuestionInput.safeParse({ nightId, questionId });
  if (!parsed.success) return { error: "That question couldn’t be found." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: row } = await host.supabase
    .from("questions")
    .select("type, text, body, options, answer, timeless_rewrite")
    .eq("id", parsed.data.questionId)
    .eq("night_id", parsed.data.nightId)
    .eq("org_id", host.orgId)
    .maybeSingle();
  const question = row ? fromQuestionColumns(row) : null;
  const rewrite = row ? readTimelessRewrite(row.timeless_rewrite) : null;
  if (!question || !rewrite)
    return { error: "There’s no suggested rewording to use." };
  const updated = withRewrite(question, rewrite);
  if (!updated || findQuestionProblem(updated))
    return {
      error:
        "This rewording can’t be applied automatically. Edit the question instead.",
    };

  const { error } = await host.supabase
    .from("questions")
    .update({
      ...toQuestionColumns(updated),
      status: "approved",
      is_time_sensitive: false,
      freshness_reason: null,
      timeless_rewrite: null,
      ai_check: null,
    })
    .eq("id", parsed.data.questionId)
    .eq("night_id", parsed.data.nightId)
    .eq("org_id", host.orgId);
  if (error) return { error: "The question couldn’t be saved. Try again." };
  refresh(parsed.data.nightId);
  return {};
}
