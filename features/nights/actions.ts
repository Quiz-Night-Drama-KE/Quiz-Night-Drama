"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getHost } from "@/lib/auth/host";
import { toQuestionColumns } from "@/lib/questions/storage";
import { toIsoDate } from "@/lib/nights/dates";
import { ensureVenue } from "@/lib/venues/ensureVenue";
import { DEMO_QUESTION_SECONDS, DEMO_ROUNDS, DEMO_TITLE, DEMO_VENUE } from "./demoNight";
import { type NewNightField, type NewNightState, newNightSchema } from "./schema";

import { type ActionResult, SIGNED_OUT, UNIQUE_VIOLATION } from "@/lib/actions/common";
import { z } from "zod";

export async function createNight(previous: NewNightState, formData: FormData): Promise<NewNightState> {
  const parsed = newNightSchema.safeParse({
    venue: formData.get("venue") ?? "",
    night_date: formData.get("night_date") ?? "",
    title: formData.get("title") ?? "",
    question_seconds: formData.get("question_seconds") ?? "",
    final_bonus: formData.get("final_bonus") ?? "",
  });
  if (!parsed.success) {
    const errors: NewNightState["errors"] = {};
    for (const issue of parsed.error.issues) {
      errors[issue.path[0] as NewNightField] ??= issue.message;
    }
    return { errors, savedCount: previous.savedCount };
  }

  const host = await getHost();
  if (!host) {
    return {
      errors: {
        form: "You’ve been signed out. Log in again to create a quiz night.",
      },
      savedCount: previous.savedCount,
    };
  }

  const { venue, night_date } = parsed.data;
  const { error } = await host.supabase.from("nights").insert({ ...parsed.data, org_id: host.orgId, owner_id: host.userId });
  if (error) {
    const day = new Date(`${night_date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const message =
      error.code === UNIQUE_VIOLATION
        ? `There’s already a quiz at ${venue} on ${day}. Pick another date or venue.`
        : "The quiz night couldn’t be saved. Try again.";
    return { errors: { form: message }, savedCount: previous.savedCount };
  }

  await ensureVenue(host, venue);
  revalidatePath("/nights");
  revalidatePath("/venues");
  return { savedCount: (previous.savedCount ?? 0) + 1 };
}

/** How many days ahead to look for a free date when earlier demo nights already took today. */
const DEMO_DATE_TRIES = 30;

/**
 * Makes a sample quiz night (2 short rounds of approved questions) so a new host can try going live,
 * then opens it. Returns an error message only when it couldn't be made.
 */
export async function createDemoNight(): Promise<{ error: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again to try a demo night." };
  const failed = { error: "The demo night couldn’t be made. Try again." };

  let nightId: string | null = null;
  for (let offset = 0; offset < DEMO_DATE_TRIES && !nightId; offset++) {
    const day = new Date();
    day.setDate(day.getDate() + offset);
    const { data, error } = await host.supabase
      .from("nights")
      .insert({ venue: DEMO_VENUE, night_date: toIsoDate(day), title: DEMO_TITLE, question_seconds: DEMO_QUESTION_SECONDS, final_bonus: false, org_id: host.orgId, owner_id: host.userId })
      .select("id")
      .single();
    if (error && error.code !== UNIQUE_VIOLATION) return failed;
    nightId = data?.id ?? null;
  }
  if (!nightId) return failed;

  const { data: rounds, error: roundsError } = await host.supabase
    .from("rounds")
    .insert(DEMO_ROUNDS.map((round, position) => ({ topic: round.topic, planned_count: round.questions.length, ai_notes: "", org_id: host.orgId, night_id: nightId, position })))
    .select("id, position");
  const roundIds = new Map((rounds ?? []).map((round) => [round.position, round.id]));
  const questions = DEMO_ROUNDS.flatMap((round, roundPosition) =>
    round.questions.map((question, position) => ({
      ...toQuestionColumns(question),
      org_id: host.orgId,
      owner_id: host.userId,
      night_id: nightId,
      round_id: roundIds.get(roundPosition),
      topic: round.topic,
      position,
      status: "approved",
      source: "manual",
    })),
  );
  const roundsMade = !roundsError && roundIds.size === DEMO_ROUNDS.length;
  const questionsError = roundsMade ? (await host.supabase.from("questions").insert(questions)).error : null;
  if (!roundsMade || questionsError) {
    // Rounds and questions go with the night (on delete cascade), so nothing half-made is left behind.
    await host.supabase.from("nights").delete().eq("id", nightId);
    return failed;
  }

  revalidatePath("/nights");
  redirect(`/nights/${nightId}`);
}

const nightIds = z.array(z.uuid()).min(1).max(500);

/**
 * Deletes quiz nights and, with them, their rounds and questions (on delete cascade). The live night
 * is never deleted: end the game first. Copies of its questions used in other nights stay there.
 */
export async function deleteNights(ids: string[]): Promise<ActionResult> {
  const parsed = nightIds.safeParse(ids);
  if (!parsed.success) return { error: "Those nights couldn’t be found. Reload the page and try again." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.from("nights").delete().in("id", parsed.data).eq("org_id", host.orgId).neq("status", "live");
  revalidatePath("/nights");
  revalidatePath("/questions");
  if (error) return { error: "The nights couldn’t be deleted. Try again." };
  return {};
}
