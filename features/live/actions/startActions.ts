"use server";

import { getHost } from "@/lib/auth/host";
import { isCheckinTone, nightCheckins, readCheckin } from "@/lib/live/checkins";
import { generatePin } from "@/lib/live/pin";
import { teamLimitsSchema } from "@/lib/live/teamLimits";
import { id, loadGame, refresh, SIGNED_OUT, UNIQUE_VIOLATION, type ActionResult } from "./liveActionHelpers";

/**
 * Starts a draft night: freezes its approved questions into a new game with a fresh PIN.
 * The optional team limits cap how many teams can join and tell teams how many players to bring.
 */
export async function startGame(nightId: string, limits: { maxTeams?: string | number | null; playersPerTeam?: string | number | null; questionSeconds?: string | number | null } = {}): Promise<ActionResult> {
  if (!id.safeParse(nightId).success) return { error: "That quiz night couldn’t be found." };
  const parsedLimits = teamLimitsSchema.safeParse(limits);
  if (!parsedLimits.success) return { error: parsedLimits.error.issues[0].message };
  const { maxTeams, playersPerTeam, questionSeconds } = parsedLimits.data;
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;

  const { data: night } = await supabase
    .from("nights")
    .select("id, org_id, status, question_seconds, final_bonus, checkin_tone, rounds!rounds_night_id_fkey(id, position, topic, checkin), questions!questions_night_id_fkey(id, round_id, position, created_at, status, type)")
    .eq("id", nightId)
    .maybeSingle();
  if (!night || night.status !== "draft") return { error: "That quiz night can’t be started." };
  if (night.questions.some((question) => question.status === "pending")) return { error: "Review every question before making the night live." };

  const rounds = [...night.rounds].sort((a, b) => a.position - b.position);
  // The check-in after each round, as the night page previews it, kept for the rounds that are played.
  const tone = isCheckinTone(night.checkin_tone) ? night.checkin_tone : "playful";
  const planned = nightCheckins(night.id, tone, rounds.map((round) => readCheckin(round.checkin)));
  const checkinOf = new Map(rounds.map((round, index) => [round.id, planned[index]]));
  const slots = rounds
    .map((round) =>
      night.questions
        .filter((question) => question.round_id === round.id)
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
        .map((question) => ({ question, round })),
    )
    .filter((roundSlots) => roundSlots.length > 0);
  if (!slots.length) return { error: "Add questions to the night before making it live." };
  const checkins = slots.map((roundSlots) => checkinOf.get(roundSlots[0].round.id) ?? null);

  // Retry with a new PIN in the rare case another running game already has it.
  let gameId: string | null = null;
  for (let attempt = 0; attempt < 5 && !gameId; attempt++) {
    const { data, error } = await supabase.from("games").insert({ org_id: night.org_id, night_id: night.id, pin: generatePin(), max_teams: maxTeams, players_per_team: playersPerTeam, question_seconds: questionSeconds ?? night.question_seconds, final_bonus: night.final_bonus, checkins }).select("id").single();
    if (data) gameId = data.id;
    else if (error?.code !== UNIQUE_VIOLATION) return { error: "The game couldn’t be started. Try again." };
    else if (error.message.includes("games_running_org_key")) return { error: "Another game is already running. End it first." };
  }
  if (!gameId) return { error: "The game couldn’t be started. Try again." };

  // Double points, when the host turned it on, go to the night's last scored question (not an info slide).
  const bonusId = night.final_bonus ? slots.flat().findLast(({ question }) => question.type !== "info")?.question.id : undefined;
  const { error: slotError } = await supabase.from("game_questions").insert(
    slots.flatMap((roundSlots, roundNumber) =>
      roundSlots.map(({ question, round }, position) => ({
        game_id: gameId,
        question_id: question.id,
        org_id: night.org_id,
        round_number: roundNumber,
        round_topic: round.topic,
        position,
        points_multiplier: question.id === bonusId ? 2 : 1,
      })),
    ),
  );
  if (slotError) {
    await supabase.from("games").delete().eq("id", gameId);
    return { error: "The game couldn’t be started. Try again." };
  }
  await supabase.from("nights").update({ status: "live" }).eq("id", night.id);
  refresh();
  return {};
}

export async function newPin(gameId: string): Promise<ActionResult> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = id.safeParse(gameId).success ? await loadGame(host, gameId) : null;
  if (!game) return { error: "That game isn’t running." };
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await host.supabase
      .from("games")
      .update({ pin: generatePin(game.pin) })
      .eq("id", gameId);
    if (!error) {
      refresh();
      return {};
    }
    if (error.code !== UNIQUE_VIOLATION) break;
  }
  return { error: "A new PIN couldn’t be made. Try again." };
}

export async function removeTeam(gameId: string, teamId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success || !id.safeParse(teamId).success) return { error: "That team couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.from("teams").delete().eq("id", teamId).eq("game_id", gameId);
  if (error) return { error: "The team couldn’t be removed. Try again." };
  refresh();
  return {};
}
