"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHost } from "@/lib/auth/host";
import { markAnswer } from "@/lib/live/answers";
import { isMarkedCorrect } from "@/lib/live/scoring";
import { generatePin } from "@/lib/live/pin";
import { advanceGame, type GamePhase, type HostStep } from "@/lib/live/state";
import { fromQuestionColumns, toQuestionColumns } from "@/lib/questions/storage";

const id = z.uuid();
const SIGNED_OUT = "You’ve been signed out. Sign in again to keep working.";
/** Postgres' code for a unique constraint violation. */
const UNIQUE_VIOLATION = "23505";

export type LiveResult = { error?: string };

function refresh() {
  revalidatePath("/live");
  revalidatePath("/library");
  revalidatePath("/quizzes");
}

type Host = NonNullable<Awaited<ReturnType<typeof getHost>>>;

async function loadGame(host: Host, gameId: string) {
  const { data } = await host.supabase
    .from("games")
    .select("id, night_id, phase, current_round, shown, marked_rounds, pin")
    .eq("id", gameId)
    .neq("phase", "closed")
    .maybeSingle();
  return data;
}

// ---------- starting ----------

/** Starts a draft night: freezes its approved questions into a new game with a fresh PIN. */
export async function startGame(nightId: string): Promise<LiveResult> {
  if (!id.safeParse(nightId).success) return { error: "That quiz night couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;

  const { data: night } = await supabase
    .from("nights")
    .select("id, org_id, status, rounds!rounds_night_id_fkey(id, position, topic), questions!questions_night_id_fkey(id, round_id, position, created_at, status)")
    .eq("id", nightId)
    .maybeSingle();
  if (!night || night.status !== "draft") return { error: "That quiz night can’t be started." };
  if (night.questions.some((question) => question.status === "pending")) return { error: "Review every question before making the night live." };

  const rounds = [...night.rounds].sort((a, b) => a.position - b.position);
  const slots = rounds
    .map((round) =>
      night.questions
        .filter((question) => question.round_id === round.id)
        .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
        .map((question) => ({ question, round })),
    )
    .filter((roundSlots) => roundSlots.length > 0);
  if (!slots.length) return { error: "Add questions to the night before making it live." };

  // Retry with a new PIN in the rare case another running game already has it.
  let gameId: string | null = null;
  for (let attempt = 0; attempt < 5 && !gameId; attempt++) {
    const { data, error } = await supabase.from("games").insert({ org_id: night.org_id, night_id: night.id, pin: generatePin() }).select("id").single();
    if (data) gameId = data.id;
    else if (error?.code !== UNIQUE_VIOLATION) return { error: "The game couldn’t be started. Try again." };
    else if (error.message.includes("games_running_org_key")) return { error: "Another game is already running. End it first." };
  }
  if (!gameId) return { error: "The game couldn’t be started. Try again." };

  const { error: slotError } = await supabase.from("game_questions").insert(
    slots.flatMap((roundSlots, roundNumber) =>
      roundSlots.map(({ question, round }, position) => ({
        game_id: gameId,
        question_id: question.id,
        org_id: night.org_id,
        round_number: roundNumber,
        round_topic: round.topic,
        position,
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

export async function newPin(gameId: string): Promise<LiveResult> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = id.safeParse(gameId).success ? await loadGame(host, gameId) : null;
  if (!game) return { error: "That game isn’t running." };
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await host.supabase.from("games").update({ pin: generatePin(game.pin) }).eq("id", gameId);
    if (!error) {
      refresh();
      return {};
    }
    if (error.code !== UNIQUE_VIOLATION) break;
  }
  return { error: "A new PIN couldn’t be made. Try again." };
}

export async function removeTeam(gameId: string, teamId: string): Promise<LiveResult> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.from("teams").delete().eq("id", id.parse(teamId)).eq("game_id", id.parse(gameId));
  if (error) return { error: "The team couldn’t be removed. Try again." };
  refresh();
  return {};
}

// ---------- moving the game on ----------

const STEPS = ["startRound", "revealNext", "endRound", "nextRound", "finish"] as const;

/** Moves the game one step on. Ending a round marks every answer in it automatically. */
export async function advance(gameId: string, step: HostStep): Promise<LiveResult> {
  if (!id.safeParse(gameId).success || !STEPS.includes(step)) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };

  const { data: slots } = await supabase.from("game_questions").select("question_id, round_number, position").eq("game_id", gameId);
  const roundSizes: number[] = [];
  for (const slot of slots ?? []) roundSizes[slot.round_number] = (roundSizes[slot.round_number] ?? 0) + 1;

  const result = advanceGame(
    { phase: game.phase as GamePhase, currentRound: game.current_round, shown: game.shown, markedRounds: game.marked_rounds },
    step,
    Array.from(roundSizes, (size) => size ?? 0),
  );
  if ("error" in result) return { error: result.error };

  if (step === "endRound") {
    // Questions the host didn't reveal weren't asked: drop them so they never show or count.
    await supabase.from("game_questions").delete().eq("game_id", gameId).eq("round_number", game.current_round).gte("position", game.shown);
    const markError = await markRound(host, gameId, game.current_round);
    if (markError) return { error: markError };
  }

  const { state } = result;
  const { error } = await supabase
    .from("games")
    .update({ phase: state.phase, current_round: state.currentRound, shown: state.shown, marked_rounds: state.markedRounds })
    .eq("id", gameId)
    // Only move on from the state this step was checked against, so double-clicks can't skip ahead.
    .eq("phase", game.phase)
    .eq("shown", game.shown)
    .eq("current_round", game.current_round);
  if (error) return { error: "The game couldn’t move on. Try again." };
  refresh();
  return {};
}

async function markRound(host: Host, gameId: string, round: number): Promise<string | null> {
  const { supabase } = host;
  const { data: slots } = await supabase.from("game_questions").select("question_id").eq("game_id", gameId).eq("round_number", round);
  const ids = (slots ?? []).map((slot) => slot.question_id);
  if (!ids.length) return null;
  const [{ data: rows }, { data: answers }] = await Promise.all([
    supabase.from("questions").select("id, type, text, body, options, answer").in("id", ids),
    supabase.from("answers").select("team_id, question_id, payload").eq("game_id", gameId).in("question_id", ids),
  ]);
  const questions = new Map((rows ?? []).map((row) => [row.id, fromQuestionColumns(row)]));
  for (const answer of answers ?? []) {
    const question = questions.get(answer.question_id);
    if (!question || question.type === "info") continue;
    const { correct, isCloseMatch } = markAnswer(answer.payload, question);
    const { error } = await supabase
      .from("answers")
      .update({ auto_correct: correct, is_close_match: isCloseMatch, override: null })
      .eq("team_id", answer.team_id)
      .eq("question_id", answer.question_id);
    if (error) return "Some answers couldn’t be marked. Try again.";
  }
  return null;
}

// ---------- marks and disputes ----------

/** Sets a team's mark on a question by hand, overriding the automatic mark. */
export async function setMark(gameId: string, teamId: string, questionId: string, isCorrect: boolean): Promise<LiveResult> {
  if (![gameId, teamId, questionId].every((value) => id.safeParse(value).success)) return { error: "That answer couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { data: team } = await host.supabase.from("teams").select("org_id").eq("id", teamId).eq("game_id", gameId).maybeSingle();
  if (!team) return { error: "That team couldn’t be found." };

  const { data: updated, error: updateError } = await host.supabase
    .from("answers")
    .update({ override: isCorrect })
    .eq("team_id", teamId)
    .eq("question_id", questionId)
    .select("team_id");
  if (updateError) return { error: "The mark couldn’t be changed. Try again." };
  if (!updated?.length) {
    // The team left it blank, so there's no answer row yet: record a blank answer with the host's mark.
    const { error } = await host.supabase
      .from("answers")
      .insert({ team_id: teamId, question_id: questionId, game_id: gameId, org_id: team.org_id, payload: { value: "" }, override: isCorrect });
    if (error) return { error: "The mark couldn’t be changed. Try again." };
  }
  refresh();
  return {};
}

/**
 * Settles a flagged mark. Awarding sets the mark to right; acceptInFuture also
 * adds the team's typed answer to the question's accepted answers.
 */
export async function settleDispute(disputeId: string, decision: "awarded" | "kept", reply: string, acceptInFuture: boolean): Promise<LiveResult> {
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
    .update({ status: decision, reply: reply.trim().slice(0, 300), decided_at: new Date().toISOString() })
    .eq("id", disputeId);
  if (error) return { error: "The flag couldn’t be settled. Try again." };
  refresh();
  return {};
}

async function acceptTypedAnswer(host: Host, teamId: string, questionId: string) {
  const { supabase } = host;
  const [{ data: answer }, { data: row }] = await Promise.all([
    supabase.from("answers").select("payload").eq("team_id", teamId).eq("question_id", questionId).maybeSingle(),
    supabase.from("questions").select("type, text, body, options, answer").eq("id", questionId).maybeSingle(),
  ]);
  const question = row ? fromQuestionColumns(row) : null;
  const typed = z.object({ value: z.string().trim().min(1).max(100) }).safeParse(answer?.payload);
  if (!question || question.type !== "typeanswer" || !typed.success) return;
  if (markAnswer(answer?.payload, question).correct) return;
  const updated = { ...question, alts: [...question.alts, typed.data.value] };
  await supabase.from("questions").update({ answer: toQuestionColumns(updated).answer }).eq("id", questionId);
}

// ---------- finishing ----------

/**
 * Closes a finished night: records where each question was used (so it isn't
 * repeated at this venue), adds the results to each question's difficulty
 * statistics, and moves the night to Quizzes.
 */
export async function closeGame(gameId: string): Promise<LiveResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase } = host;
  const game = await loadGame(host, gameId);
  if (!game || game.phase !== "final") return { error: "Finish the quiz before closing the night." };

  const [{ count: openDisputes }, { data: slots }, { data: teams }, { data: answers }, { data: night }] = await Promise.all([
    supabase.from("disputes").select("id", { count: "exact", head: true }).eq("game_id", gameId).eq("status", "open"),
    supabase.from("game_questions").select("question_id, org_id").eq("game_id", gameId),
    supabase.from("teams").select("id").eq("game_id", gameId),
    supabase.from("answers").select("question_id, auto_correct, override").eq("game_id", gameId),
    supabase.from("nights").select("id, venue, night_date").eq("id", game.night_id).maybeSingle(),
  ]);
  if (openDisputes) return { error: "Settle every flagged mark before closing the night." };
  if (!night) return { error: "This game’s quiz night couldn’t be found." };

  const venueKey = (night.venue ?? "").trim().toLowerCase();
  const usedOn = new Date().toISOString().slice(0, 10);
  if (slots?.length && venueKey) {
    const { error } = await supabase.from("question_uses").upsert(
      slots.map((slot) => ({ question_id: slot.question_id, night_id: night.id, org_id: slot.org_id, venue_key: venueKey, used_on: usedOn })),
      { onConflict: "question_id,night_id", ignoreDuplicates: true },
    );
    if (error) return { error: "The night couldn’t be closed. Try again." };
  }

  // Difficulty comes from real results: every team that played counts, right or not.
  const teamCount = teams?.length ?? 0;
  const { data: stats } = slots?.length
    ? await supabase.from("questions").select("id, type, times_played, times_correct").in("id", slots.map((slot) => slot.question_id))
    : { data: [] };
  for (const question of stats ?? []) {
    if (question.type === "info" || !teamCount) continue;
    const correct = (answers ?? []).filter((answer) => answer.question_id === question.id && isMarkedCorrect({ autoCorrect: answer.auto_correct, override: answer.override })).length;
    await supabase
      .from("questions")
      .update({ times_played: question.times_played + teamCount, times_correct: question.times_correct + correct })
      .eq("id", question.id);
  }

  await supabase.from("nights").update({ status: "played" }).eq("id", night.id);
  const { error } = await supabase.from("games").update({ phase: "closed", closed_at: new Date().toISOString() }).eq("id", gameId);
  if (error) return { error: "The night couldn’t be closed. Try again." };
  refresh();
  return {};
}

/** Ends a game without saving results: the night goes back to the Library as a draft. */
export async function abandonGame(gameId: string): Promise<LiveResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const game = await loadGame(host, gameId);
  if (!game) return { error: "That game isn’t running." };
  const { error } = await host.supabase.from("games").update({ phase: "closed", closed_at: new Date().toISOString() }).eq("id", gameId);
  if (error) return { error: "The game couldn’t be ended. Try again." };
  await host.supabase.from("nights").update({ status: "draft" }).eq("id", game.night_id);
  refresh();
  return {};
}
