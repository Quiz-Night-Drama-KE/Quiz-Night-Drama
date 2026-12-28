import { isMarkedCorrect, type Mark, pointsFor } from "./marks";

export function rankByScore<T extends { name: string }>(entries: T[], scoreOf: (entry: T) => number): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => scoreOf(b) - scoreOf(a) || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => scoreOf(other) === scoreOf(entry)) + 1 }));
}

export type QuestionOutcome = "correct" | "partial" | "wrong" | "none";

export type RoundResultRow = {
  teamId: string;
  name: string;
  avatar?: number;
  colour?: number;
  rank: number;
  results: QuestionOutcome[];
  roundScore: number;
  total: number | null;
};

export type RoundResults = {
  roundNumber: number;
  topic: string;
  questionCount: number;
  isFinalRound: boolean;
  rows: RoundResultRow[];
};

type ResultRound = { number: number; topic: string; questions: { id: string }[] };

export function roundResults(
  teams: { id: string; name: string; avatar?: number | null; colour?: number | null }[],
  rounds: ResultRound[],
  answers: ({ teamId: string; questionId: string } & Mark)[],
  markedRounds: number,
): RoundResults[] {
  const answerOf = new Map(answers.map((answer) => [`${answer.teamId}:${answer.questionId}`, answer]));
  const totals = new Map(teams.map((team) => [team.id, 0]));
  const lastRound = Math.max(-1, ...rounds.map((round) => round.number));
  return rounds
    .filter((round) => round.number < markedRounds)
    .sort((a, b) => a.number - b.number)
    .map((round) => {
      const scored = round.questions;
      const isFinalRound = round.number === lastRound;
      const rows = teams.map((team) => {
        const results: QuestionOutcome[] = scored.map((question) => {
          const answer = answerOf.get(`${team.id}:${question.id}`);
          if (!answer) return "none";
          if (isMarkedCorrect(answer)) return "correct";
          return pointsFor(answer) > 0 ? "partial" : "wrong";
        });
        const roundScore = scored.reduce((sum, question) => sum + pointsFor(answerOf.get(`${team.id}:${question.id}`)), 0);
        const total = (totals.get(team.id) ?? 0) + roundScore;
        totals.set(team.id, total);
        return { teamId: team.id, name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0, results, roundScore, total: isFinalRound ? null : total };
      });
      return {
        roundNumber: round.number,
        topic: round.topic,
        questionCount: scored.length,
        isFinalRound,
        rows: rankByScore(rows, (row) => row.roundScore),
      };
    });
}
