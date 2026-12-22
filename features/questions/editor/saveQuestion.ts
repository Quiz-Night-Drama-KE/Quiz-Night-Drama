"use server";

import { z } from "zod";
import { getHost as signedInHost, orgIdOfNight } from "@/lib/auth/host";
import { findDuplicate } from "@/lib/import/similarity";
import { isTrueFalseOptions } from "@/lib/questions/kinds";
import { questionSchema } from "@/lib/questions/schema";
import { toQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { refresh, shuffled } from "@/lib/actions/revalidate";
import { questionsUsedAtVenue } from "@/lib/nights/venueHistory";
import { findNightRepeat, nightRepeatMessage, questionsInNight } from "@/lib/nights/nightRepeats";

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

/** What a question repeats: one in this night (never allowed), or one this venue has heard (allowed on purpose). */
export type RepeatCheck = { nightRepeat?: string; venueRepeat?: VenueRepeat };

/**
 * Checks a question as soon as the host has written it, before the answers: the same check Save makes,
 * so the warning shows under the question instead of after Save.
 */
export async function checkForRepeat(input: { nightId: string; text: string; questionId?: string }): Promise<RepeatCheck> {
  const parsed = z.object({ nightId: id, text: z.string().trim().min(8).max(500), questionId: id.optional() }).safeParse(input);
  if (!parsed.success) return {};
  const host = await signedInHost();
  if (!host) return {};
  const { nightId, text, questionId } = parsed.data;
  const repeat = findNightRepeat(text, await questionsInNight(host.supabase, nightId), questionId);
  if (repeat) return { nightRepeat: `${nightRepeatMessage(repeat)}. Ask something else.` };
  if (questionId) return {};
  const venueRepeat = await findVenueRepeat(host, nightId, text);
  return venueRepeat ? { venueRepeat } : {};
}

export async function saveQuestion(
  input: SaveQuestionInput,
): Promise<ActionResult & RepeatCheck> {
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

  // Never the same question twice in one night, in any round: there's no reason to allow it.
  if (question.type !== "info") {
    const repeat = findNightRepeat(question.text, await questionsInNight(host.supabase, nightId), questionId);
    if (repeat) return { nightRepeat: `${nightRepeatMessage(repeat)}. Ask something else.` };
  }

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
