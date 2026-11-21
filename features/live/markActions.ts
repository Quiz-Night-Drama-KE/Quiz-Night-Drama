"use server";

import { getHost } from "@/lib/auth/host";
import { acceptTypedAnswer, id, loadGame, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

/** Sets a team's mark on a question by hand, overriding the automatic mark. */
export async function setMark(gameId: string, teamId: string, questionId: string, isCorrect: boolean): Promise<ActionResult> {
  if (![gameId, teamId, questionId].every((value) => id.safeParse(value).success)) return { error: "That answer couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { data: team } = await host.supabase.from("teams").select("org_id").eq("id", teamId).eq("game_id", gameId).maybeSingle();
  if (!team) return { error: "That team couldn’t be found." };

  const { data: updated, error: updateError } = await host.supabase.from("answers").update({ override: isCorrect }).eq("game_id", gameId).eq("team_id", teamId).eq("question_id", questionId).select("team_id");
  if (updateError) return { error: "The mark couldn’t be changed. Try again." };
  if (!updated?.length) {
    // The team left it blank, so there's no answer row yet: record a blank answer with the host's mark.
    const { error } = await host.supabase.from("answers").insert({
      team_id: teamId,
      question_id: questionId,
      game_id: gameId,
      org_id: team.org_id,
      payload: { value: "" },
      override: isCorrect,
    });
    if (error) return { error: "The mark couldn’t be changed. Try again." };
  }
  refresh();
  return {};
}

/**
 * Settles a flagged mark. Awarding sets the mark to right; acceptInFuture also
 * adds the team's typed answer to the question's accepted answers.
 */
export async function settleDispute(disputeId: string, decision: "awarded" | "kept", reply: string, acceptInFuture: boolean): Promise<ActionResult> {
  if (!id.safeParse(disputeId).success || !["awarded", "kept"].includes(decision)) return { error: "That flag couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const { data: dispute } = await supabase.from("disputes").select("id, game_id, team_id, question_id, status").eq("id", disputeId).maybeSingle();
  if (!dispute || dispute.status !== "open") return { error: "That flag has already been settled." };

  if (decision === "awarded") {
    const result = await setMark(dispute.game_id, dispute.team_id, dispute.question_id, true);
    if (result.error) return result;
    if (acceptInFuture) await acceptTypedAnswer(host, dispute.team_id, dispute.question_id);
  }
  const { error } = await supabase
    .from("disputes")
    .update({
      status: decision,
      reply: reply.trim().slice(0, 300),
      decided_at: new Date().toISOString(),
    })
    .eq("id", disputeId);
  if (error) return { error: "The flag couldn’t be settled. Try again." };
  refresh();
  return {};
}
