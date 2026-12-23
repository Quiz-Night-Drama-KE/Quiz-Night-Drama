import "server-only";

import { connection } from "next/server";
import { type Difficulty, measuredDifficulty } from "@/lib/questions/difficulty";
import { fromQuestionColumns } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";

/** The most questions one quiz page shows; real quizzes have well under this. */
const MAX_QUESTIONS = 500;

export type PastQuiz = {
  id: string;
  title: string;
  venue: string | null;
  nightDate: string;
  imported: boolean;
  questionCount: number;
  /** Played in the app with teams, so there are results to download; imports have none. */
  hasTeamResults: boolean;
  /** Every question, numbered in quiz order. */
  questions: { id: string; number: number; question: Question | null; difficulty: ReturnType<typeof measuredDifficulty> }[];
  /** The whole quiz, from recorded results (Quiz.com exports and closed nights). */
  summary: {
    /** Share of answers that were right, or null when there are no results. */
    percentCorrect: number | null;
    difficulty: Record<Difficulty, number>;
    /** Teams or players who answered the most-played question. */
    players: number;
  };
};

/** A played quiz with all its questions, or null if it isn't the host's (RLS) or isn't played. */
export async function getPastQuiz(nightId: string): Promise<PastQuiz | null> {
  await connection();
  const supabase = await createClient();
  const { data: night, error } = await supabase
    .from("nights")
    .select("id, title, venue, night_date, imported, status, questions!questions_night_id_fkey(count)")
    .eq("id", nightId)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load this quiz: ${error.message}`);
  if (!night || night.status !== "played") return null;

  const questionCount = night.questions[0]?.count ?? 0;

  const { data: rows, error: questionsError } = await supabase
    .from("questions")
    .select("id, type, text, body, options, answer, times_played, times_correct")
    .eq("night_id", nightId)
    .order("position")
    .order("created_at")
    .limit(MAX_QUESTIONS);
  if (questionsError) throw new Error(`Couldn't load this quiz's questions: ${questionsError.message}`);

  const { data: results } = await supabase.from("questions").select("times_played, times_correct").eq("night_id", nightId).neq("type", "info");
  const played = (results ?? []).reduce((sum, row) => sum + row.times_played, 0);
  const correct = (results ?? []).reduce((sum, row) => sum + row.times_correct, 0);
  const difficulty: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };
  for (const row of results ?? []) {
    const level = measuredDifficulty(row.times_played, row.times_correct)?.level;
    if (level) difficulty[level]++;
  }

  const { data: games } = await supabase.from("games").select("id").eq("night_id", nightId).eq("phase", "closed");
  const gameIds = (games ?? []).map((game) => game.id);
  const { count: teamCount } = gameIds.length ? await supabase.from("teams").select("id", { count: "exact", head: true }).in("game_id", gameIds) : { count: 0 };

  return {
    id: night.id,
    title: night.title,
    venue: night.venue,
    nightDate: night.night_date,
    imported: night.imported,
    questionCount,
    hasTeamResults: (teamCount ?? 0) > 0,
    questions: rows.map((row, index) => ({
      id: row.id,
      number: index + 1,
      question: fromQuestionColumns(row),
      difficulty: row.type === "info" ? null : measuredDifficulty(row.times_played, row.times_correct),
    })),
    summary: {
      percentCorrect: played ? Math.round((correct / played) * 100) : null,
      difficulty,
      players: Math.max(0, ...(results ?? []).map((row) => row.times_played)),
    },
  };
}
