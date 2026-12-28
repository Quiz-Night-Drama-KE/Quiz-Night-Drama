"use server";

import { getHost } from "@/lib/auth/host";
import { advanceGame, type GamePhase, type HostStep, revealError, type RevealStep } from "@/lib/live/state";
import { closeGame } from "./closeActions";
import { id, loadGame, markRound, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

const STEPS = ["startRound", "revealNext", "endRound", "nextRound", "finish"] as const;

export async function advance(gameId: string, step: HostStep): Promise<ActionResult> {
  if (!id.safeParse(gameId).success || !STEPS.includes(step)) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };

  const { data: slots } = await supabase.from("game_questions").select("question_id, round_number, position").eq("game_id", gameId);
  const roundSizes: number[] = [];
  for (const slot of slots ?? []) roundSizes[slot.round_number] = (roundSizes[slot.round_number] ?? 0) + 1;

  if ((step === "revealNext" || step === "endRound") && game.phase === "question" && !game.leaderboard_shown) {
    const current = slots?.find((slot) => slot.round_number === game.current_round && slot.position === game.shown - 1);
    if (current) return { error: "Reveal the answer first." };
  }

  const result = advanceGame(
    {
      phase: game.phase as GamePhase,
      currentRound: game.current_round,
      shown: game.shown,
      markedRounds: game.marked_rounds,
    },
    step,
    Array.from(roundSizes, (size) => size ?? 0),
  );
  if ("error" in result) return { error: result.error };

  const { state } = result;
  const before = { phase: game.phase, current_round: game.current_round, shown: game.shown, marked_rounds: game.marked_rounds, leaderboard_shown: game.leaderboard_shown, extra_seconds: game.extra_seconds, revealed_at: game.revealed_at };
  const { data: claimed, error } = await supabase
    .from("games")
    .update({
      phase: state.phase,
      current_round: state.currentRound,
      shown: state.shown,
      marked_rounds: state.markedRounds,
      leaderboard_shown: false,
      extra_seconds: 0,
      ...(state.phase === "question" && (state.shown !== game.shown || state.currentRound !== game.current_round) ? { revealed_at: new Date().toISOString() } : {}),
    })
    .eq("id", gameId)
    .eq("phase", game.phase)
    .eq("shown", game.shown)
    .eq("current_round", game.current_round)
    .select("id");
  if (error) return { error: "The game couldn’t move on. Try again." };
  if (!claimed?.length) {
    refresh();
    return { error: "The game has already moved on, maybe from another tab." };
  }

  if (step === "endRound") {
    await supabase.from("game_questions").delete().eq("game_id", gameId).eq("round_number", game.current_round).gte("position", game.shown);
    const markError = await markRound(host, gameId, game.current_round);
    if (markError) {
      await supabase.from("games").update(before).eq("id", gameId).eq("phase", state.phase).eq("current_round", state.currentRound).eq("shown", state.shown);
      refresh();
      return { error: markError };
    }
  }
  refresh();
  return {};
}

export async function revealPlace(gameId: string, place: number): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { count: openDisputes } = await supabase.from("disputes").select("id", { count: "exact", head: true }).eq("game_id", gameId).eq("status", "open");
  const current = (game.reveal_step ?? null) as RevealStep;
  const refusal = revealError(game.phase as GamePhase, current, place, openDisputes ?? 0);
  if (refusal) return { error: refusal };
  const update = supabase.from("games").update({ reveal_step: place }).eq("id", gameId).eq("phase", "final");
  const { error } = await (current === null ? update.is("reveal_step", null) : update.eq("reveal_step", current));
  if (error) return { error: "That place couldn’t be revealed. Try again." };
  if (place === 1) return closeGame(gameId);
  refresh();
  return {};
}

export async function abandonGame(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { error } = await host.supabase.from("games").update({ phase: "closed", closed_at: new Date().toISOString() }).eq("id", gameId);
  if (error) return { error: "The game couldn’t be ended. Try again." };
  await host.supabase.from("nights").update({ status: "draft" }).eq("id", game.night_id).eq("status", "live");
  refresh();
  return {};
}
