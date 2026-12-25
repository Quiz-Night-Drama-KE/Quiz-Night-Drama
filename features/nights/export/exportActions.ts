"use server";

import { z } from "zod";
import { id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost, type Host } from "@/lib/auth/host";
import { chunks } from "@/lib/supabase/chunks";
import { selectAllPages } from "@/lib/supabase/selectAllPages";
import { buildQuestionsSheet, buildResultsSheet } from "@/lib/nights/resultsReports";
import { type ResultsAnswer, type ResultsDispute, type ResultsQuestion, type SheetCell } from "@/lib/nights/resultsSheet";
import { maxPointsOf } from "@/lib/questions/music";
import { fromQuestionColumns } from "@/lib/questions/storage";

/** The most nights one export takes. */
const MAX_NIGHTS = 50;

const nightIdsSchema = z.array(id).min(1).max(MAX_NIGHTS);

/**
 * One night's reports, ready for the browser to save: rows is the results (the CSV, and the Results sheet in
 * a workbook) and questionRows the per-question stats (the Questions sheet).
 */
export type NightSheet = { id: string; title: string; nightDate: string; rows: SheetCell[][]; questionRows: SheetCell[][] };

/**
 * The results reports of each chosen past night (played in the app or imported): the Quiz.com
 * results and question stats. Team names only: no emails, IPs or device details. Only the host's own organization's nights; drafts and live nights are left out.
 */
export async function exportNightResults(nightIds: string[]): Promise<{ error?: string; sheets?: NightSheet[] }> {
  const parsed = nightIdsSchema.safeParse(nightIds);
  if (!parsed.success) return { error: `Choose between 1 and ${MAX_NIGHTS} past nights to export.` };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { supabase, orgId } = host;
  const ids = [...new Set(parsed.data)];

  const { data: nights, error } = await supabase
    .from("nights")
    .select("id, title, night_date")
    .eq("org_id", orgId)
    .eq("status", "played")
    .in("id", ids)
    .order("night_date", { ascending: false });
  if (error) return { error: "The results couldn’t be loaded. Try again." };
  if (!nights?.length) return { error: "Those nights have no results to export." };

  const { data: games } = await supabase
    .from("games")
    .select("id, night_id, created_at")
    .eq("org_id", orgId)
    .eq("phase", "closed")
    .in(
      "night_id",
      nights.map((night) => night.id),
    )
    .order("created_at", { ascending: false });
  // A night run twice keeps its latest closed game.
  const gameOf = new Map<string, string>();
  for (const game of games ?? []) if (!gameOf.has(game.night_id)) gameOf.set(game.night_id, game.id);
  const gameIds = [...gameOf.values()];
  const importedIds = nights.filter((night) => !gameOf.has(night.id)).map((night) => night.id);

  // Fifty nights hold more rows than one request returns, so every list here is read a page at a time.
  const [slots, teams, answerPages, importedQuestions, rounds, disputes] = await Promise.all([
    gameIds.length
      ? selectAllPages((from, to) => supabase.from("game_questions").select("game_id, question_id, round_number, round_topic, position, points_multiplier").eq("org_id", orgId).in("game_id", gameIds).order("round_number").order("position").order("game_id").range(from, to))
      : [],
    gameIds.length
      ? selectAllPages((from, to) => supabase.from("teams").select("id, game_id, name").eq("org_id", orgId).in("game_id", gameIds).order("joined_at").order("id").range(from, to))
      : [],
    Promise.all(gameIds.map((gameId) => loadAnswers(supabase, orgId, gameId))),
    importedIds.length
      ? selectAllPages((from, to) => supabase.from("questions").select("id, night_id, round_id, position, type, text, body, options, answer").eq("org_id", orgId).in("night_id", importedIds).order("position").order("id").range(from, to))
      : [],
    importedIds.length
      ? selectAllPages((from, to) => supabase.from("rounds").select("id, position, topic").eq("org_id", orgId).in("night_id", importedIds).order("id").range(from, to))
      : [],
    gameIds.length
      ? selectAllPages((from, to) => supabase.from("disputes").select("game_id, team_id, question_id, status").eq("org_id", orgId).in("game_id", gameIds).order("id").range(from, to))
      : [],
  ]);

  // In chunks: thousands of ids don't fit in one request's URL.
  const slotIds = [...new Set((slots ?? []).map((slot) => slot.question_id))];
  const slotPages = await Promise.all(
    chunks(slotIds).map((chunk) => supabase.from("questions").select("id, type, text, body, options, answer").eq("org_id", orgId).in("id", chunk)),
  );
  // A sheet with rows missing would look complete, so any failed read stops the export.
  if (!slots || !teams || !importedQuestions || !rounds || !disputes || answerPages.includes(null) || slotPages.some((page) => page.error))
    return { error: "The results couldn’t be loaded. Try again." };
  const answers = answerPages.flatMap((page) => page ?? []);
  const slotQuestions = slotPages.flatMap((page) => page.data ?? []);
  const questionOf = new Map(
    [...slotQuestions, ...importedQuestions].map((row) => [row.id, fromQuestionColumns(row)]),
  );
  const roundPosition = new Map((rounds ?? []).map((round) => [round.id, round.position]));
  const roundTopic = new Map((rounds ?? []).map((round) => [round.id, round.topic]));

  const sheets = nights.map((night): NightSheet => {
    const gameId = gameOf.get(night.id);
    const questions: ResultsQuestion[] = gameId
      ? (slots ?? []).filter((slot) => slot.game_id === gameId).flatMap((slot) => {
          const question = questionOf.get(slot.question_id);
          return question ? [{ id: slot.question_id, question, multiplier: slot.points_multiplier, round: { number: slot.round_number + 1, topic: slot.round_topic } }] : [];
        })
      : (importedQuestions ?? [])
          .filter((row) => row.night_id === night.id)
          .sort((a, b) => (roundPosition.get(a.round_id ?? "") ?? 0) - (roundPosition.get(b.round_id ?? "") ?? 0) || a.position - b.position)
          .flatMap((row) => {
            const question = questionOf.get(row.id);
            const round = row.round_id ? { number: (roundPosition.get(row.round_id) ?? 0) + 1, topic: roundTopic.get(row.round_id) ?? "" } : undefined;
            return question ? [{ id: row.id, question, multiplier: 1, round }] : [];
          });
    const itemOf = new Map(questions.map((item) => [item.id, item]));
    const nightAnswers: ResultsAnswer[] = gameId
      ? answers
          .filter((answer) => answer.game_id === gameId && itemOf.has(answer.question_id))
          .map((answer) => {
            const item = itemOf.get(answer.question_id)!;
            return {
              teamId: answer.team_id,
              questionId: answer.question_id,
              payload: answer.payload,
              answerMs: answer.answer_ms,
              mark: {
                autoCorrect: answer.auto_correct,
                override: answer.override,
                autoPoints: answer.auto_points,
                overridePoints: answer.override_points,
                maxPoints: maxPointsOf(item.question) * item.multiplier,
              },
            };
          })
      : [];
    const nightTeams = gameId ? (teams ?? []).filter((team) => team.game_id === gameId).map((team) => ({ id: team.id, name: team.name })) : [];
    const nightDisputes: ResultsDispute[] = gameId
      ? (disputes ?? []).filter((dispute) => dispute.game_id === gameId).map((dispute) => ({ teamId: dispute.team_id, questionId: dispute.question_id, status: dispute.status }))
      : [];
    const report = { title: night.title, nightDate: night.night_date, questions, teams: nightTeams, answers: nightAnswers, disputes: nightDisputes };
    return {
      id: night.id,
      title: night.title,
      nightDate: night.night_date,
      rows: buildResultsSheet(report),
      questionRows: buildQuestionsSheet(report),
    };
  });
  return { sheets };
}

/** Every answer of one game. */
function loadAnswers(supabase: Host["supabase"], orgId: string, gameId: string) {
  return selectAllPages((from, to) =>
    supabase
      .from("answers")
      .select("game_id, team_id, question_id, payload, auto_correct, auto_points, override, override_points, answer_ms")
      .eq("org_id", orgId)
      .eq("game_id", gameId)
      .order("team_id")
      .order("question_id")
      .range(from, to),
  );
}
