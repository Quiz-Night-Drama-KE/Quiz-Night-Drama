"use server";

import { getHost } from "@/lib/auth/host";
import { acceptTypedAnswer, id, loadGame, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

/** Sets a team's mark on a question by hand, overriding the automatic mark. */
export async function setMark(gameId: string, teamId: string, questionId: string, isCorrect: boolean): Promise<ActionResult> {
  return saveMark(gameId, teamId, questionId, { override: isCorrect, override_points: null });
}

/**
 * Sets a team's points by hand on a question worth more than 1 (a music question naming the song
 * and the artist: 0, 1 or 2). Full points also count as "right" wherever only right/wrong shows.
 */
export async function setPoints(gameId: string, teamId: string, questionId: string, points: number, maxPoints: number): Promise<ActionResult> {
  if (!Number.isInteger(points) || !Number.isInteger(maxPoints) || maxPoints < 1 || maxPoints > 2 || points < 0 || points > maxPoints) {
    return { error: "Those points aren’t possible for this question." };
  }
  return saveMark(gameId, teamId, questionId, { override: points === maxPoints, override_points: points });
}

async function saveMark(gameId: string, teamId: string, questionId: string, mark: { override: boolean; override_points: number | null }): Promise<ActionResult> {
  if (![gameId, teamId, questionId].every((value) => id.safeParse(value).success)) return { error: "That answer couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { data: team } = await host.supabase.from("teams").select("org_id").eq("id", teamId).eq("game_id", gameId).maybeSingle();
  if (!team) return { error: "That team couldn’t be found." };

  const { data: updated, error: updateError } = await host.supabase.from("answers").update(mark).eq("game_id", gameId).eq("team_id", teamId).eq("question_id", questionId).select("team_id");
  if (updateError) return { error: "The mark couldn’t be changed. Try again." };
  if (!updated?.length) {
    // The team left it blank, so there's no answer row yet: record a blank answer with the host's mark.
    const { error } = await host.supabase.from("answers").insert({
      team_id: teamId,
      question_id: questionId,
      game_id: gameId,
      org_id: team.org_id,
      payload: { value: "" },
      ...mark,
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
