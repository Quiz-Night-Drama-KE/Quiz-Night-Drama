"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost, type Host } from "@/lib/auth/host";
import { bulkIds, chunks, NOT_FOUND } from "./bulkIds";

/**
 * An imported night is only its questions, so once its last question is deleted it goes too
 * (Nights would otherwise list an empty import). Nights run in the app stay: they have games.
 */
async function deleteEmptyPastNights(host: Host, nightIds: string[]): Promise<void> {
  for (const chunk of chunks(nightIds)) {
    const { data: nights } = await host.supabase.from("nights").select("id, questions!questions_night_id_fkey(count)").in("id", chunk).eq("org_id", host.orgId).or("status.eq.played,imported.eq.true");
    const empty = (nights ?? []).filter((night) => !(night.questions as unknown as { count: number }[])?.[0]?.count).map((night) => night.id);
    if (empty.length) await host.supabase.from("nights").delete().in("id", empty).eq("org_id", host.orgId);
  }
  revalidatePath("/nights");
}

/**
 * Permanently deletes questions, and with them every trace in past nights: their answers,
 * results and the venue record that stops them repeating. Copies reused in later played or imported
 * nights go too, so a deleted question never comes back. Past nights (played or imported) left with no questions are deleted too.
 */
export async function deleteLibraryQuestions(questionIds: string[]): Promise<ActionResult> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return { error: NOT_FOUND };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const isBulk = parsed.data.length > 1;
  const failed = (): ActionResult => {
    revalidatePath("/questions");
    return { error: `The ${isBulk ? "questions" : "question"} couldn’t be deleted. Try again.` };
  };
  let deleted = 0;
  const touchedNights = new Set<string>();
  for (const chunk of chunks([...new Set(parsed.data)])) {
    const { data: found, error: lookupError } = await host.supabase.from("questions").select("id").in("id", chunk).eq("org_id", host.orgId);
    if (lookupError) return failed();
    const foundIds = (found ?? []).map((row) => row.id);
    if (!foundIds.length) continue;
    const { data: copies, error: copiesError } = await host.supabase
      .from("questions")
      .select("id, nights!questions_night_id_fkey!inner(status, imported)")
      .in("copied_from", foundIds)
      .eq("org_id", host.orgId)
      .or("status.eq.played,imported.eq.true", { referencedTable: "nights" });
    if (copiesError) return failed();
    const ids = [...(copies ?? []).map((row) => row.id), ...foundIds];
    const { data, error } = await host.supabase.from("questions").delete().in("id", ids).eq("org_id", host.orgId).select("id, night_id");
    if (error) return failed();
    deleted += data?.length ?? 0;
    for (const row of data ?? []) if (row.night_id) touchedNights.add(row.night_id);
  }
  await deleteEmptyPastNights(host, [...touchedNights]);
  if (!deleted) return { error: NOT_FOUND };
  revalidatePath("/questions");
  return {};
}

/** Deletes one question for good, as {@link deleteLibraryQuestions} does. */
export async function deleteLibraryQuestion(questionId: string): Promise<ActionResult> {
  if (!id.safeParse(questionId).success) return { error: NOT_FOUND };
  return deleteLibraryQuestions([questionId]);
}
