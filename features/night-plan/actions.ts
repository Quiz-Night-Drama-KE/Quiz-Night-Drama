"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { newNightSchema, type NewNightField, type NewNightState } from "@/features/nights/schema";
import { getHost as signedInHost, orgIdOfNight } from "@/lib/auth/host";
import { ensureVenue } from "@/lib/venues/ensureVenue";
import { type ActionResult, fieldErrors, id, refresh, SIGNED_OUT, UNIQUE_VIOLATION } from "./actionHelpers";
import { type RoundFormState, roundSchema } from "./roundSchema";

export type { RoundFormState };
export type { ActionResult };
export type { SaveQuestionInput, VenueRepeat } from "./questionActions";

// ---------- the night ----------

function nightSaveError(code: string | undefined, venue: string, nightDate: string): string {
  if (code !== UNIQUE_VIOLATION) return "The details couldn’t be saved. Try again.";
  const day = new Date(`${nightDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `There’s already a quiz at ${venue} on ${day}. Pick another date or venue.`;
}

export async function updateNight(nightId: string, previous: NewNightState, formData: FormData): Promise<NewNightState> {
  const parsed = newNightSchema.safeParse({
    venue: formData.get("venue") ?? "",
    night_date: formData.get("night_date") ?? "",
    title: formData.get("title") ?? "",
    question_seconds: formData.get("question_seconds") ?? "",
    final_bonus: formData.get("final_bonus") ?? "",
  });
  if (!parsed.success) return { errors: fieldErrors<NewNightField>(parsed.error.issues), savedCount: previous.savedCount };
  const host = await signedInHost();
  if (!host || !id.safeParse(nightId).success) return { errors: { form: SIGNED_OUT }, savedCount: previous.savedCount };

  const { error } = await host.supabase.from("nights").update(parsed.data).eq("id", nightId);
  if (error) {
    return { errors: { form: nightSaveError(error.code, parsed.data.venue, parsed.data.night_date) }, savedCount: previous.savedCount };
  }
  await ensureVenue(host, parsed.data.venue);
  refresh(nightId);
  revalidatePath("/venues");
  return { savedCount: (previous.savedCount ?? 0) + 1 };
}

export async function deleteNight(nightId: string): Promise<ActionResult> {
  const host = await signedInHost();
  if (!host) return { error: SIGNED_OUT };
  // Rounds and questions go with it (on delete cascade).
  const { error } = await host.supabase.from("nights").delete().eq("id", id.parse(nightId));
  if (error) return { error: "The quiz night couldn’t be deleted. Try again." };
  revalidatePath("/nights");
  redirect("/nights");
}
// ---------- rounds ----------

export async function addRound(nightId: string, previous: RoundFormState, formData: FormData): Promise<RoundFormState> {
  const parsed = roundSchema.safeParse({
    topic: formData.get("topic") ?? "",
    planned_count: formData.get("planned_count") ?? "",
    ai_notes: formData.get("ai_notes") ?? "",
  });
  if (!parsed.success) return { errors: fieldErrors<keyof z.infer<typeof roundSchema>>(parsed.error.issues), savedCount: previous.savedCount };
  const host = await signedInHost();
  if (!host || !id.safeParse(nightId).success) return { errors: { form: SIGNED_OUT }, savedCount: previous.savedCount };

  const orgId = await orgIdOfNight(host.supabase, nightId);
  if (!orgId) return { errors: { form: "This quiz night couldn’t be found." }, savedCount: previous.savedCount };

  const { data: last } = await host.supabase.from("rounds").select("position").eq("night_id", nightId).order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await host.supabase.from("rounds").insert({ ...parsed.data, org_id: orgId, night_id: nightId, position: last ? last.position + 1 : 0 });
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
