"use server";

import { z } from "zod";
import { type ActionResult, id, SIGNED_OUT } from "@/lib/actions/common";
import { refresh } from "@/lib/actions/revalidate";
import { getHost } from "@/lib/auth/host";
import { CHECKIN_TONES, checkinSchema, type Checkin } from "@/lib/live/checkins";

/** The night's check-ins between rounds: the playful or workplace built-in set, or none at all. */
export async function setCheckinTone(nightId: string, tone: string): Promise<ActionResult> {
  const parsed = z.object({ nightId: id, tone: z.enum(CHECKIN_TONES) }).safeParse({ nightId, tone });
  if (!parsed.success) return { error: "That choice isn’t valid." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.from("nights").update({ checkin_tone: parsed.data.tone }).eq("id", parsed.data.nightId).eq("status", "draft");
  if (error) return { error: "The check-ins couldn’t be saved. Try again." };
  refresh(parsed.data.nightId);
  return {};
}

/** A round's own check-in, or null to go back to the built-in one. */
export async function saveRoundCheckin(nightId: string, roundId: string, checkin: Checkin | null): Promise<ActionResult> {
  const ids = z.object({ nightId: id, roundId: id }).safeParse({ nightId, roundId });
  if (!ids.success) return { error: "That round couldn’t be found." };
  const parsed = checkin === null ? null : checkinSchema.safeParse(checkin);
  if (parsed && !parsed.success) return { error: parsed.error.issues[0].message };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase
    .from("rounds")
    .update({ checkin: parsed ? parsed.data : null })
    .eq("id", ids.data.roundId)
    .eq("night_id", ids.data.nightId);
  if (error) return { error: "The check-in couldn’t be saved. Try again." };
  refresh(ids.data.nightId);
  return {};
}
