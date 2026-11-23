"use server";

import { z } from "zod";
import { withSuggestedAnswer } from "@/lib/ai/checkVerdict";
import { readTimelessRewrite, type TimelessRewrite } from "@/lib/ai/freshness";
import {
  REJECTION_REASON_KEYS,
  type RejectionReason,
} from "@/lib/ai/rejections";
import { getHost as signedInHost, orgIdOfNight } from "@/lib/auth/host";
import { findDuplicate } from "@/lib/import/similarity";
import { isTrueFalseOptions } from "@/lib/questions/kinds";
import { questionSchema } from "@/lib/questions/schema";
import {
  describeAnswer,
  fromQuestionColumns,
  toQuestionColumns,
} from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import {
  type ActionResult,
  id,
  refresh,
  shuffled,
  SIGNED_OUT,
} from "./actionHelpers";
import { questionsUsedAtVenue } from "./venueHistory";

type Host = NonNullable<Awaited<ReturnType<typeof signedInHost>>>;

const saveQuestionInput = z.object({
  nightId: id,
  roundId: id,
  /** Present when editing an existing question. */
  questionId: id.optional(),
  question: questionSchema,
  /** Set when the host has seen the "already asked at this venue" warning and wants it anyway. */
  allowVenueRepeat: z.boolean().optional(),
});

export type SaveQuestionInput = {
  nightId: string;
  roundId: string;
  questionId?: string;
  question: Question;
  allowVenueRepeat?: boolean;
};

/** A new question that was already asked at this night's venue. The host can still save it on purpose. */
export type VenueRepeat = { text: string; usedOn: string };

/** A similar question already asked at this night's venue, if any. */
async function findVenueRepeat(
  host: Host,
  nightId: string,
  text: string,
): Promise<VenueRepeat | undefined> {
  const used = await questionsUsedAtVenue(host.supabase, nightId);
  const repeat = findDuplicate(
    text,
    used.map((entry) => entry.text),
  );
  return repeat ? used.find((entry) => entry.text === repeat) : undefined;
}

/** Adds a host-written question at the end of its round. */
async function insertQuestion(
  host: Host,
  nightId: string,
  roundId: string,
  columns: ReturnType<typeof toQuestionColumns>,
): Promise<ActionResult> {
  const orgId = await orgIdOfNight(host.supabase, nightId);
  if (!orgId) return { error: "This quiz night couldn’t be found." };
  const [{ count }, { data: round }] = await Promise.all([
    host.supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("round_id", roundId),
    host.supabase
      .from("rounds")
      .select("topic")
      .eq("id", roundId)
      .maybeSingle(),
  ]);
  const { error } = await host.supabase.from("questions").insert({
    ...columns,
    org_id: orgId,
    owner_id: host.userId,
    night_id: nightId,
    round_id: roundId,
    topic: round?.topic.trim().slice(0, 80) ?? null,
    position: count ?? 0,
    // Questions the host writes are approved; AI and imported ones wait for review.
    status: "approved",
    source: "manual",
  });
  return error ? { error: "The question couldn’t be saved. Try again." } : {};
}

export async function saveQuestion(
  input: SaveQuestionInput,
): Promise<ActionResult & { venueRepeat?: VenueRepeat }> {
  const parsed = saveQuestionInput.safeParse(input);
  if (!parsed.success)
    return {
      error:
        "Something in this question isn’t valid. Check each part and try again.",
    };
  const { nightId, roundId, questionId } = parsed.data;
  let question = parsed.data.question as Question;
  const problem = findQuestionProblem(question);
  if (problem) return { error: problem };

  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  if (
    !questionId &&
    !parsed.data.allowVenueRepeat &&
    question.type !== "info"
  ) {
    const venueRepeat = await findVenueRepeat(host, nightId, question.text);
    if (venueRepeat) return { venueRepeat };
  }

  // The editor lists the correct option first; shuffle so it isn't always option A.
  if (question.type === "button" && !isTrueFalseOptions(question.options))
    question = { ...question, options: shuffled(question.options) };
  const columns = toQuestionColumns(question);

  if (questionId) {
    const { error } = await host.supabase
      .from("questions")
      .update(columns)
      .eq("id", questionId)
      .eq("night_id", nightId);
    if (error) return { error: "The question couldn’t be saved. Try again." };
  } else {
    const result = await insertQuestion(host, nightId, roundId, columns);
    if (result.error) return result;
  }
  refresh(nightId);
  return {};
}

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

export async function approveQuestions(
  nightId: string,
  questionIds: string[],
): Promise<ActionResult> {
  const ids = z.array(id).min(1).safeParse(questionIds);
  if (!ids.success) return { error: "Choose a question to approve." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase
    .from("questions")
    .update({ status: "approved" })
    .in("id", ids.data)
    .eq("night_id", id.parse(nightId))
    .eq("status", "pending");
  if (error)
    return { error: "Those questions couldn’t be approved. Try again." };
  refresh(nightId);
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
