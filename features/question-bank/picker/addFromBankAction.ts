"use server";

import { z } from "zod";
import { refresh } from "@/lib/actions/revalidate";
import { id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { readTimelessRewrite } from "@/lib/ai/freshness";
import type { Json } from "@/lib/database.types";
import { findDuplicate } from "@/lib/import/similarity";
import { findNightRepeat, nightRepeatMessage, questionsInNight } from "@/lib/nights/nightRepeats";

/** Fallback reason when AI flagged a question without saying why. */
const MAY_HAVE_CHANGED = "The answer may have changed since this was written.";

/** The copy's AI note for a question flagged as possibly out of date, shown in review with the suggested rewording. */
function outOfDateCheck(reason: string, rewrite: Json | null) {
  return {
    verdict: "unsure" as const,
    note: `May be out of date: ${reason}`,
    suggest: "",
    by: "checker" as const,
    promptVersion: "freshness-1",
    outOfDate: { reason, rewrite: readTimelessRewrite(rewrite) },
  };
}

/**
 * Copies past questions into a round. The originals stay as they were. The copies start approved,
 * except ones AI flagged as possibly out of date: those wait for the host's review with the reason.
 */
export async function addFromBank(
  nightId: string,
  roundId: string,
  questionIds: string[],
): Promise<{ error?: string; added?: number }> {
  const ids = z.array(id).min(1).max(21).safeParse(questionIds);
  if (
    !id.safeParse(nightId).success ||
    !id.safeParse(roundId).success ||
    !ids.success
  )
    return { error: "Choose up to 21 questions." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };

  const [{ data: round }, { data: originals }, inNight] = await Promise.all([
    host.supabase
      .from("rounds")
      .select(
        "org_id, planned_count, questions!questions_round_id_night_id_fkey(id)",
      )
      .eq("id", roundId)
      .eq("night_id", nightId)
      .maybeSingle(),
    host.supabase
      .from("questions")
      .select(
        "id, type, text, body, options, answer, topic, times_played, times_correct, freshness_checked_at, is_time_sensitive, freshness_reason, timeless_rewrite",
      )
      .in("id", ids.data)
      .eq("org_id", host.orgId)
      .is("archived_at", null),
    questionsInNight(host.supabase, nightId),
  ]);
  if (!round || !originals?.length)
    return { error: "This round couldn’t be found." };
  const have = round.questions.length;
  if (have + originals.length > round.planned_count) {
    return {
      error: `This round has room for ${Math.max(0, round.planned_count - have)} more. Choose fewer questions.`,
    };
  }
  // Keep the order the host chose.
  const ordered = ids.data.flatMap((questionId) =>
    originals.filter((original) => original.id === questionId),
  );
  // Never the same question twice in one night: not one already in a round, nor two of the picks.
  for (const [index, original] of ordered.entries()) {
    const repeat = findNightRepeat(original.text, inNight);
    if (repeat) return { error: `${nightRepeatMessage(repeat)}. Untick it and try again.` };
    const twin = findDuplicate(original.text, ordered.slice(0, index).map((earlier) => earlier.text));
    if (twin) return { error: `Two of your picks ask the same thing: “${twin}”. Untick one.` };
  }
  const { error } = await host.supabase.from("questions").insert(
    ordered.map((original, index) => ({
      org_id: round.org_id,
      owner_id: host.userId,
      night_id: nightId,
      round_id: roundId,
      position: have + index,
      type: original.type,
      text: original.text,
      body: original.body,
      options: original.options,
      answer: original.answer,
      topic: original.topic,
      // Carry the measured difficulty over, so the host sees how it played before.
      times_played: original.times_played,
      times_correct: original.times_correct,
      status: original.is_time_sensitive ? "pending" : "approved",
      source: "library",
      copied_from: original.id,
      freshness_checked_at: original.freshness_checked_at,
      is_time_sensitive: original.is_time_sensitive,
      freshness_reason: original.freshness_reason,
      timeless_rewrite: original.timeless_rewrite,
      ai_check: original.is_time_sensitive
        ? outOfDateCheck(
            original.freshness_reason ?? MAY_HAVE_CHANGED,
            original.timeless_rewrite,
          )
        : null,
    })),
  );
  if (error) return { error: "The questions couldn’t be added. Try again." };
  refresh(nightId);
  return { added: ordered.length };
}
