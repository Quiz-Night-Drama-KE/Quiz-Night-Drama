"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { newNightSchema, type NewNightField, type NewNightState } from "@/features/nights/schema";
import { questionSchema } from "@/lib/questions/schema";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { REJECTION_REASON_KEYS, type RejectionReason } from "@/lib/ai/rejections";
import { findDuplicate } from "@/lib/import/similarity";
import { describeAnswer, fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";
import { questionsUsedAtVenue } from "./venueHistory";
import { type RoundFormState, roundSchema } from "./roundSchema";

export type { RoundFormState };
import { getHost as signedInHost, orgIdOfNight } from "@/lib/auth/host";

/** Postgres' code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";
const id = z.uuid();

export type ActionResult = { error?: string };


const SIGNED_OUT = "You’ve been signed out. Sign in again to keep working.";

function refresh(nightId: string) {
  revalidatePath(`/library/${nightId}`);
  revalidatePath("/library");
}

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swap = randomInt(index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

// ---------- the night ----------

export async function updateNight(nightId: string, previous: NewNightState, formData: FormData): Promise<NewNightState> {
  const parsed = newNightSchema.safeParse({
    venue: formData.get("venue") ?? "",
    night_date: formData.get("night_date") ?? "",
    title: formData.get("title") ?? "",
  });
  if (!parsed.success) {
    const errors: NewNightState["errors"] = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as NewNightField] ??= issue.message;
    return { errors, savedCount: previous.savedCount };
  }
  const host = await signedInHost();
  if (!host || !id.safeParse(nightId).success) return { errors: { form: SIGNED_OUT }, savedCount: previous.savedCount };

  const { error } = await host.supabase.from("nights").update(parsed.data).eq("id", nightId);
  if (error) {
    const { venue, night_date } = parsed.data;
    const day = new Date(`${night_date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return {
      errors: {
        form:
          error.code === UNIQUE_VIOLATION
            ? `There’s already a quiz at ${venue} on ${day}. Pick another date or venue.`
            : "The details couldn’t be saved. Try again.",
      },
      savedCount: previous.savedCount,
    };
  }
  refresh(nightId);
  return { savedCount: (previous.savedCount ?? 0) + 1 };
}

export async function deleteNight(nightId: string): Promise<ActionResult> {
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  // Rounds and questions go with it (on delete cascade).
  const { error } = await host.supabase.from("nights").delete().eq("id", id.parse(nightId));
  if (error) return { error: "The quiz night couldn’t be deleted. Try again." };
  revalidatePath("/library");
  redirect("/library");
}

// ---------- rounds ----------


export async function addRound(nightId: string, previous: RoundFormState, formData: FormData): Promise<RoundFormState> {
  const parsed = roundSchema.safeParse({
    topic: formData.get("topic") ?? "",
    planned_count: formData.get("planned_count") ?? "",
    ai_notes: formData.get("ai_notes") ?? "",
  });
  if (!parsed.success) {
    const errors: RoundFormState["errors"] = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof z.infer<typeof roundSchema>] ??= issue.message;
    return { errors, savedCount: previous.savedCount };
  }
  const host = await signedInHost();
  if (!host || !id.safeParse(nightId).success) return { errors: { form: SIGNED_OUT }, savedCount: previous.savedCount };

  const orgId = await orgIdOfNight(host.supabase, nightId);
  if (!orgId) return { errors: { form: "This quiz night couldn’t be found." }, savedCount: previous.savedCount };

  const { data: last } = await host.supabase
    .from("rounds")
    .select("position")
    .eq("night_id", nightId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await host.supabase
    .from("rounds")
    .insert({ ...parsed.data, org_id: orgId, night_id: nightId, position: last ? last.position + 1 : 0 });
  if (error) return { errors: { form: "The round couldn’t be added. Try again." }, savedCount: previous.savedCount };

  refresh(nightId);
  return { savedCount: (previous.savedCount ?? 0) + 1 };
}

export async function removeRound(nightId: string, roundId: string): Promise<ActionResult> {
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  // Its questions go with it (on delete cascade).
  const { error } = await host.supabase.from("rounds").delete().eq("id", id.parse(roundId)).eq("night_id", id.parse(nightId));
  if (error) return { error: "The round couldn’t be removed. Try again." };
  refresh(nightId);
  return {};
}

// ---------- questions ----------

const saveQuestionInput = z.object({
  nightId: id,
  roundId: id,
  /** Present when editing an existing question. */
  questionId: id.optional(),
  question: questionSchema,
  /** Set when the host has seen the "already asked at this venue" warning and wants it anyway. */
  allowVenueRepeat: z.boolean().optional(),
});

export type SaveQuestionInput = { nightId: string; roundId: string; questionId?: string; question: Question; allowVenueRepeat?: boolean };

/** A new question that was already asked at this night's venue. The host can still save it on purpose. */
export type VenueRepeat = { text: string; usedOn: string };

export async function saveQuestion(input: SaveQuestionInput): Promise<ActionResult & { venueRepeat?: VenueRepeat }> {
  const parsed = saveQuestionInput.safeParse(input);
  if (!parsed.success) return { error: "Something in this question isn’t valid. Check each part and try again." };
  const { nightId, roundId, questionId } = parsed.data;
  let question = parsed.data.question as Question;
  const problem = findQuestionProblem(question);
  if (problem) return { error: problem };

  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  if (!questionId && !parsed.data.allowVenueRepeat && question.type !== "info") {
    const used = await questionsUsedAtVenue(host.supabase, nightId);
    const repeat = findDuplicate(question.text, used.map((entry) => entry.text));
    if (repeat) return { venueRepeat: used.find((entry) => entry.text === repeat)! };
  }

  // The editor lists the correct option first; shuffle so it isn't always option A.
  if (question.type === "button") question = { ...question, options: shuffled(question.options) };
  const columns = toQuestionColumns(question);

  if (questionId) {
    const { error } = await host.supabase.from("questions").update(columns).eq("id", questionId).eq("night_id", nightId);
    if (error) return { error: "The question couldn’t be saved. Try again." };
  } else {
    const orgId = await orgIdOfNight(host.supabase, nightId);
    if (!orgId) return { error: "This quiz night couldn’t be found." };
    const { count } = await host.supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("round_id", roundId);
    const { error } = await host.supabase.from("questions").insert({
      ...columns,
      org_id: orgId,
      owner_id: host.userId,
      night_id: nightId,
      round_id: roundId,
      position: count ?? 0,
      // Questions the host writes are approved; AI and imported ones wait for review.
      status: "approved",
      source: "manual",
    });
    if (error) return { error: "The question couldn’t be saved. Try again." };
  }
  refresh(nightId);
  return {};
}

/**
 * Rejects a question waiting for review, keeping the host's reasons so AI can
 * avoid the same problems next time, then removes the question.
 */
export async function rejectQuestion(nightId: string, questionId: string, reasons: string[], note: string): Promise<ActionResult> {
  const parsed = z
    .object({ nightId: id, questionId: id, reasons: z.array(z.enum(REJECTION_REASON_KEYS as [RejectionReason, ...RejectionReason[]])).max(8), note: z.string().trim().max(300) })
    .safeParse({ nightId, questionId, reasons, note });
  if (!parsed.success) return { error: "That rejection isn’t valid. Try again." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };

  const { data: row } = await host.supabase
    .from("questions")
    .select("org_id, text, type, body, options, answer, rounds!questions_round_id_night_id_fkey(topic)")
    .eq("id", parsed.data.questionId)
    .eq("night_id", parsed.data.nightId)
    .maybeSingle();
  if (!row) return { error: "This question couldn’t be found. Reload the page and try again." };

  if (parsed.data.reasons.length || parsed.data.note) {
    const question = fromQuestionColumns(row);
    const round = Array.isArray(row.rounds) ? row.rounds[0] : row.rounds;
    const { error } = await host.supabase.from("rejections").insert({
      org_id: row.org_id,
      topic: round?.topic ?? "",
      question_text: row.text.slice(0, 500),
      answer: (question && question.type !== "info" ? describeAnswer(question) : "").slice(0, 300),
      reasons: parsed.data.reasons,
      note: parsed.data.note,
    });
    if (error) return { error: "Your feedback couldn’t be saved. Try again." };
  }
  return deleteQuestion(parsed.data.nightId, parsed.data.questionId);
}

/** Saves a night's round order after the host drags rounds around. */
export async function reorderRounds(nightId: string, roundIds: string[]): Promise<ActionResult> {
  const parsed = z.object({ nightId: id, roundIds: z.array(id).min(1).max(50) }).safeParse({ nightId, roundIds });
  if (!parsed.success) return { error: "That order isn’t valid." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.rpc("reorder_rounds", { target_night_id: parsed.data.nightId, ordered_round_ids: parsed.data.roundIds });
  if (error) return { error: "The new order couldn’t be saved. Reload the page and try again." };
  refresh(parsed.data.nightId);
  return {};
}

/** Saves a round's question order after the host drags questions around. */
export async function reorderQuestions(nightId: string, roundId: string, questionIds: string[]): Promise<ActionResult> {
  const parsed = z.object({ nightId: id, roundId: id, questionIds: z.array(id).min(1).max(50) }).safeParse({ nightId, roundId, questionIds });
  if (!parsed.success) return { error: "That order isn’t valid." };
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.rpc("reorder_questions", { target_round_id: parsed.data.roundId, ordered_question_ids: parsed.data.questionIds });
  if (error) return { error: "The new order couldn’t be saved. Reload the page and try again." };
  refresh(parsed.data.nightId);
  return {};
}

export async function deleteQuestion(nightId: string, questionId: string): Promise<ActionResult> {
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.from("questions").delete().eq("id", id.parse(questionId)).eq("night_id", id.parse(nightId));
  if (error) return { error: "The question couldn’t be deleted. Try again." };
  refresh(nightId);
  return {};
}

export async function approveQuestions(nightId: string, questionIds: string[]): Promise<ActionResult> {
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
  if (error) return { error: "Those questions couldn’t be approved. Try again." };
  refresh(nightId);
  return {};
}
