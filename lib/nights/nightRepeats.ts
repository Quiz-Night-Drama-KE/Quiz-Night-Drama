import "server-only";

import type { Host } from "@/lib/auth/host";
import { findDuplicate } from "@/lib/import/similarity";

/** A question already in the night, and which round holds it (null when it's in no round). */
export type NightQuestion = { id: string; text: string; roundNumber: number | null };

/** Every question in a night, with its round's number, so a new one can be checked against them. */
export async function questionsInNight(supabase: Host["supabase"], nightId: string): Promise<NightQuestion[]> {
  const [{ data: questions }, { data: rounds }] = await Promise.all([
    supabase.from("questions").select("id, text, round_id").eq("night_id", nightId),
    supabase.from("rounds").select("id, position").eq("night_id", nightId).order("position"),
  ]);
  const order = (rounds ?? []).map((round) => round.id);
  return (questions ?? []).map((question) => {
    const index = question.round_id ? order.indexOf(question.round_id) : -1;
    return { id: question.id, text: question.text, roundNumber: index === -1 ? null : index + 1 };
  });
}

/** The question in the night that `text` repeats (the same or nearly), ignoring `exceptId` (the one being edited). */
export function findNightRepeat(text: string, inNight: NightQuestion[], exceptId?: string): NightQuestion | undefined {
  const others = inNight.filter((question) => question.id !== exceptId);
  const repeat = findDuplicate(
    text,
    others.map((question) => question.text),
  );
  return repeat === null ? undefined : others.find((question) => question.text === repeat);
}

/** "Round 2 already asks this: “…”", for errors. */
export function nightRepeatMessage(repeat: NightQuestion): string {
  const where = repeat.roundNumber ? `Round ${repeat.roundNumber} already asks this` : "This night already asks this";
  return `${where}: “${repeat.text}”`;
}
