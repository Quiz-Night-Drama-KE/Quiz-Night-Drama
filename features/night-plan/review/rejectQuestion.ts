"use server";

import { z } from "zod";
import {
  REJECTION_REASON_KEYS,
  type RejectionReason,
} from "@/lib/ai/rejections";
import { getHost as signedInHost } from "@/lib/auth/host";
import { describeAnswer, fromQuestionColumns } from "@/lib/questions/storage";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { refresh } from "@/lib/actions/revalidate";

/**
 * Rejects a question waiting for review, keeping the host's reasons so AI can
 * avoid the same problems next time, then removes the question.
 */
export async function rejectQuestion(
  nightId: string,
  questionId: string,
  reasons: string[],
  note: string,
): Promise<ActionResult> {
  const parsed = z
    .object({
      nightId: id,
      questionId: id,
      reasons: z
        .array(
          z.enum(
            REJECTION_REASON_KEYS as [RejectionReason, ...RejectionReason[]],
          ),
        )
        .max(8),
      note: z.string().trim().max(300),
    })
    .safeParse({ nightId, questionId, reasons, note });
  if (!parsed.success)
    return { error: "That rejection isn’t valid. Try again." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: row } = await host.supabase
    .from("questions")
    .select(
      "org_id, text, type, body, options, answer, rounds!questions_round_id_night_id_fkey(topic)",
    )
    .eq("id", parsed.data.questionId)
    .eq("night_id", parsed.data.nightId)
    .maybeSingle();
  if (!row)
    return {
      error: "This question couldn’t be found. Reload the page and try again.",
    };

  if (parsed.data.reasons.length || parsed.data.note) {
    const question = fromQuestionColumns(row);
    const round = Array.isArray(row.rounds) ? row.rounds[0] : row.rounds;
    const { error } = await host.supabase.from("rejections").insert({
      org_id: row.org_id,
      topic: round?.topic ?? "",
      question_text: row.text.slice(0, 500),
      answer: (question && question.type !== "info"
        ? describeAnswer(question)
        : ""
      ).slice(0, 300),
      reasons: parsed.data.reasons,
      note: parsed.data.note,
    });
    if (error) return { error: "Your feedback couldn’t be saved. Try again." };
  }
  return deleteQuestion(parsed.data.nightId, parsed.data.questionId);
}

export async function deleteQuestion(
  nightId: string,
  questionId: string,
): Promise<ActionResult> {
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase
    .from("questions")
    .delete()
    .eq("id", id.parse(questionId))
    .eq("night_id", id.parse(nightId));
  if (error) return { error: "The question couldn’t be deleted. Try again." };
  refresh(nightId);
  return {};
}
