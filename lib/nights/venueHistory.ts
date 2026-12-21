import "server-only";

import type { Host } from "@/lib/auth/host";

export type UsedQuestion = { text: string; usedOn: string };

/**
 * Every question already asked at this night's venue (recorded when a night closes).
 * The same regulars come back, so these mustn't be asked there again.
 */
export async function questionsUsedAtVenue(supabase: Host["supabase"], nightId: string): Promise<UsedQuestion[]> {
  const { data: night } = await supabase.from("nights").select("org_id, venue_key").eq("id", nightId).maybeSingle();
  if (!night?.venue_key) return [];
  const { data } = await supabase
    .from("question_uses")
    .select("used_on, questions!question_uses_question_id_fkey(text)")
    .eq("org_id", night.org_id)
    .eq("venue_key", night.venue_key)
    .order("used_on", { ascending: false })
    .limit(1000);
  return (data ?? []).flatMap((row) => {
    const question = Array.isArray(row.questions) ? row.questions[0] : row.questions;
    return question ? [{ text: question.text, usedOn: row.used_on }] : [];
  });
}
