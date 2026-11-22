export type Mark = {
  autoCorrect: boolean | null;
  override: boolean | null;
  /** Questions worth more than 1 (music asking for song and artist): automatic and host points. */
  autoPoints?: number | null;
  overridePoints?: number | null;
  /** What the question is worth; 1 unless said otherwise. */
  maxPoints?: number;
};

/**
 * An answer's points, the same rule as private.answer_points in the database: the host's points,
 * else the host's right/wrong (full or nothing), else the automatic points, else 1 if automatically right.
 */
export function pointsFor(mark: Mark | undefined): number {
  if (!mark) return 0;
  if (mark.overridePoints != null) return mark.overridePoints;
  if (mark.override != null) return mark.override ? (mark.maxPoints ?? 1) : 0;
  if (mark.autoPoints != null) return mark.autoPoints;
  return mark.autoCorrect ? 1 : 0;
}

/** Fully right: every point the question is worth. Unmarked counts as wrong. */
export function isMarkedCorrect(mark: Mark | undefined): boolean {
  return !!mark && pointsFor(mark) >= (mark.maxPoints ?? 1);
}

export type Standing = { teamId: string; name: string; score: number; rank: number };

/** Teams by score, highest first; ties share a rank and are listed by name. */
export function standings(
  teams: { id: string; name: string }[],
  marks: { teamId: string; questionId: string; mark: Mark }[],
  scoredQuestionIds: Set<string>,
): Standing[] {
  const scores = new Map(teams.map((team) => [team.id, 0]));
  for (const { teamId, questionId, mark } of marks) {
    if (scoredQuestionIds.has(questionId) && scores.has(teamId)) {
      scores.set(teamId, (scores.get(teamId) ?? 0) + pointsFor(mark));
    }
  }
  return rankByScore(
    teams.map((team) => ({ teamId: team.id, name: team.name, score: scores.get(team.id) ?? 0 })),
    (entry) => entry.score,
  );
}

/** Ranks entries by score, highest first; ties share a rank and are listed by name. */
export function rankByScore<T extends { name: string }>(entries: T[], scoreOf: (entry: T) => number): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => scoreOf(b) - scoreOf(a) || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => scoreOf(other) === scoreOf(entry)) + 1 }));
}

/** How a team did on one question: right, partly right (some of its points), wrong, or no answer at all. */
export type QuestionResult = "correct" | "partial" | "wrong" | "none";

export type RoundResultRow = {
  teamId: string;
  name: string;
  /** Rank by this round's score alone. */
  rank: number;
  /** One per scored question in the round, in order. */
  results: QuestionResult[];
  roundScore: number;
  /** Running total after this round, or null after the final round so the winner stays a surprise. */
  total: number | null;
};

export type RoundResults = {
  roundNumber: number;
  topic: string;
  questionCount: number;
  isFinalRound: boolean;
  rows: RoundResultRow[];
};

type ResultRound = { number: number; topic: string; questions: { id: string; isScored: boolean }[] };

/**
 * Each marked round's results: every team's mark per scored question, ranked by that
 * round's score, with the running total (hidden after the final round).
 */
export function roundResults(
  teams: { id: string; name: string }[],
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
      const scored = round.questions.filter((question) => question.isScored);
      const isFinalRound = round.number === lastRound;
      const rows = teams.map((team) => {
        const results: QuestionResult[] = scored.map((question) => {
          const answer = answerOf.get(`${team.id}:${question.id}`);
          if (!answer) return "none";
          if (isMarkedCorrect(answer)) return "correct";
          return pointsFor(answer) > 0 ? "partial" : "wrong";
        });
        const roundScore = scored.reduce((sum, question) => sum + pointsFor(answerOf.get(`${team.id}:${question.id}`)), 0);
        const total = (totals.get(team.id) ?? 0) + roundScore;
        totals.set(team.id, total);
        return { teamId: team.id, name: team.name, results, roundScore, total: isFinalRound ? null : total };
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

/** A podium place: 1 is the winner, 2 the 1st runner-up, 3 the 2nd runner-up. */
export type PodiumPlace = { place: 1 | 2 | 3; label: string; teams: string[]; score: number };

const PLACE_LABELS = { 1: "Winner", 2: "1st runner-up", 3: "2nd runner-up" } as const;

/** The top three scores from final standings; tied teams share a place. */
export function podium(finalStandings: Standing[]): PodiumPlace[] {
  const places: PodiumPlace[] = [];
  for (const entry of finalStandings) {
    const current = places.at(-1);
    if (current && current.score === entry.score) {
      current.teams.push(entry.name);
      continue;
    }
    if (places.length === 3) break;
    const place = (places.length + 1) as PodiumPlace["place"];
    places.push({ place, label: PLACE_LABELS[place], teams: [entry.name], score: entry.score });
  }
  return places;
}
