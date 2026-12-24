"use server";

import { revalidatePath } from "next/cache";
import { fieldErrors, id, UNIQUE_VIOLATION } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { ensureVenue } from "@/lib/venues/ensureVenue";
import { findDuplicate } from "@/lib/import/similarity";
import { questionsUsedAtVenue, type UsedQuestion } from "@/lib/nights/venueHistory";
import { type NewNightField, type NewNightState, newNightSchema } from "./schema";

/** Questions with no round (common in imports) go into new rounds of this many, so the copy can go live. */
const LOOSE_ROUND_SIZE = 20;

const QUESTION_COLUMNS =
  "id, round_id, position, created_at, type, text, body, options, answer, topic, times_played, times_correct, status, copied_from, freshness_checked_at, is_time_sensitive, freshness_reason, timeless_rewrite, ai_check";

type SourceQuestion = {
  id: string;
  round_id: string | null;
  position: number;
  created_at: string;
  type: string;
  text: string;
  body: string | null;
  options: unknown;
  answer: unknown;
  topic: string | null;
  times_played: number;
  times_correct: number;
  status: string;
  copied_from: string | null;
  freshness_checked_at: string | null;
  is_time_sensitive: boolean | null;
  freshness_reason: string | null;
  timeless_rewrite: unknown;
  ai_check: unknown;
};

const FAILED = "The night couldn’t be copied. Try again.";

/** The review note on a copy the new night's venue has already heard, so the host can swap it out. */
function venueRepeatCheck(used: UsedQuestion) {
  const day = new Date(`${used.usedOn.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return { verdict: "unsure" as const, note: `Asked at this venue on ${day}. The regulars may remember it: keep it, or leave it out and add another.`, suggest: "", by: "checker" as const, promptVersion: "venue-repeat-1" };
}

/**
 * "Duplicate": a new draft night at the venue, date and title the host chose, with a copy of every round and
 * question of the original (played, imported or a draft). Copies point back to the original question, so the
 * Questions page still lists each question once and venue history still stops repeats.
 */
export async function duplicateNight(sourceId: string, previous: NewNightState, formData: FormData): Promise<NewNightState> {
  const keep = { savedCount: previous.savedCount };
  if (!id.safeParse(sourceId).success) return { errors: { form: "That quiz night couldn’t be found." }, ...keep };
  const parsed = newNightSchema.safeParse({ venue: formData.get("venue") ?? "", night_date: formData.get("night_date") ?? "", title: formData.get("title") ?? "" });
  if (!parsed.success) return { errors: fieldErrors<NewNightField>(parsed.error.issues), ...keep };
  const host = await getHost();
  if (!host) return { errors: { form: "You’ve been signed out. Log in again to copy this night." }, ...keep };

  const { data: source } = await host.supabase
    .from("nights")
    .select(`id, question_seconds, checkin_tone, rounds!rounds_night_id_fkey(id, position, topic, planned_count, ai_notes, checkin), questions!questions_night_id_fkey(${QUESTION_COLUMNS})`)
    .eq("id", sourceId)
    .eq("org_id", host.orgId)
    .maybeSingle();
  if (!source) return { errors: { form: "That quiz night couldn’t be found." }, ...keep };

  const { venue, night_date } = parsed.data;
  const { data: night, error: nightError } = await host.supabase
    .from("nights")
    .insert({ ...parsed.data, question_seconds: source.question_seconds, checkin_tone: source.checkin_tone, org_id: host.orgId, owner_id: host.userId })
    .select("id")
    .single();
  if (!night) {
    const day = new Date(`${night_date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const message = nightError?.code === UNIQUE_VIOLATION ? `There’s already a quiz at ${venue} on ${day}. Pick another date or venue.` : FAILED;
    return { errors: { form: message }, ...keep };
  }

  // Anything that fails after the night exists removes it again, so there's never a half copy.
  const undo = async (): Promise<NewNightState> => {
    await host.supabase.from("nights").delete().eq("id", night.id).eq("org_id", host.orgId);
    return { errors: { form: FAILED }, ...keep };
  };

  // What the new night's venue has heard: copies of those wait for review, flagged, instead of going in silently.
  const heard = await questionsUsedAtVenue(host.supabase, night.id);
  const heardAt = (text: string) => {
    const repeat = findDuplicate(text, heard.map((used) => used.text));
    return repeat === null ? undefined : heard.find((used) => used.text === repeat);
  };

  const questions = [...(source.questions as unknown as SourceQuestion[])].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
  const rounds = [...source.rounds].sort((a, b) => a.position - b.position);
  const loose = questions.filter((question) => !question.round_id || !rounds.some((round) => round.id === question.round_id));
  const looseRounds = Array.from({ length: Math.ceil(loose.length / LOOSE_ROUND_SIZE) }, (_, index) => loose.slice(index * LOOSE_ROUND_SIZE, (index + 1) * LOOSE_ROUND_SIZE));

  const roundRows = [
    ...rounds.map((round, index) => ({ topic: round.topic, planned_count: round.planned_count, ai_notes: round.ai_notes, checkin: round.checkin, position: index })),
    ...looseRounds.map((group, index) => ({ topic: `Round ${rounds.length + index + 1}`, planned_count: group.length, ai_notes: "", checkin: null, position: rounds.length + index })),
  ];
  if (roundRows.length) {
    const { data: newRounds, error } = await host.supabase
      .from("rounds")
      .insert(roundRows.map((round) => ({ ...round, night_id: night.id, org_id: host.orgId })))
      .select("id, position");
    if (error || !newRounds) return undo();
    const roundAt = new Map(newRounds.map((round) => [round.position, round.id]));
    const roundFor = new Map<string, string>();
    rounds.forEach((round, index) => roundFor.set(round.id, roundAt.get(index)!));
    looseRounds.forEach((group, index) => group.forEach((question) => roundFor.set(question.id, roundAt.get(rounds.length + index)!)));

    const positions = new Map<string, number>();
    const questionRows = questions.map((question) => {
      const roundId = question.round_id && roundFor.has(question.round_id) ? roundFor.get(question.round_id)! : roundFor.get(question.id)!;
      const position = positions.get(roundId) ?? 0;
      const heardHere = question.type === "info" ? undefined : heardAt(question.text);
      positions.set(roundId, position + 1);
      return {
        org_id: host.orgId,
        owner_id: host.userId,
        night_id: night.id,
        round_id: roundId,
        position,
        type: question.type,
        text: question.text,
        body: question.body,
        options: question.options,
        answer: question.answer,
        topic: question.topic,
        times_played: question.times_played,
        times_correct: question.times_correct,
        // A question that may be out of date waits for the host's review before the copy can go live.
        status: question.is_time_sensitive || heardHere ? "pending" : question.status,
        source: "library",
        copied_from: question.copied_from ?? question.id,
        freshness_checked_at: question.freshness_checked_at,
        is_time_sensitive: question.is_time_sensitive,
        freshness_reason: question.freshness_reason,
        timeless_rewrite: question.timeless_rewrite,
        ai_check: heardHere ? venueRepeatCheck(heardHere) : question.ai_check,
      };
    });
    if (questionRows.length) {
      const { error: questionError } = await host.supabase.from("questions").insert(questionRows as never);
      if (questionError) return undo();
    }
  }

  await ensureVenue(host, venue);
  revalidatePath("/nights");
  revalidatePath("/venues");
  return { savedCount: (previous.savedCount ?? 0) + 1, nightId: night.id };
}
