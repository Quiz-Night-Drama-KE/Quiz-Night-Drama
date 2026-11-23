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

/** timeMs: the team's total answer time on questions it scored on; it breaks ties on points. */
export type Standing = { teamId: string; name: string; score: number; timeMs: number; rank: number };

/**
 * Teams by score, highest first. Teams on the same points are split by time: the lower total time
 * on the answers they scored on ranks higher, so fast wrong guesses never help. Only teams equal on
 * both share a rank (listed by name).
 */
export function standings(
  teams: { id: string; name: string }[],
  marks: { teamId: string; questionId: string; mark: Mark; answerMs?: number | null }[],
  scoredQuestionIds: Set<string>,
): Standing[] {
  const totals = new Map(teams.map((team) => [team.id, { score: 0, timeMs: 0 }]));
  for (const { teamId, questionId, mark, answerMs } of marks) {
    const total = totals.get(teamId);
    if (!scoredQuestionIds.has(questionId) || !total) continue;
    const points = pointsFor(mark);
    total.score += points;
    if (points > 0) total.timeMs += answerMs ?? 0;
  }
  const entries = teams.map((team) => ({ teamId: team.id, name: team.name, ...(totals.get(team.id) ?? { score: 0, timeMs: 0 }) }));
  const order = (a: (typeof entries)[number], b: (typeof entries)[number]) => b.score - a.score || a.timeMs - b.timeMs;
  const sorted = [...entries].sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => order(other, entry) === 0) + 1 }));
}

/** "3.1s": how far apart two teams on the same points are, for the leaderboard and podium. */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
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
/** isAheadOnTime: the next team had the same points, so this place was won on answer time. */
export type PodiumPlace = { place: 1 | 2 | 3; label: string; teams: string[]; score: number; isAheadOnTime?: boolean };

const PLACE_LABELS = { 1: "Winner", 2: "1st runner-up", 3: "2nd runner-up" } as const;

/** The top three places from final standings (points, then time); only teams equal on both share a place. */
export function podium(finalStandings: Standing[]): PodiumPlace[] {
  const places: PodiumPlace[] = [];
  let lastRank = 0;
  for (const entry of finalStandings) {
    const current = places.at(-1);
    if (current && entry.rank === lastRank) {
      current.teams.push(entry.name);
      continue;
    }
    if (places.length === 3) break;
    const place = (places.length + 1) as PodiumPlace["place"];
    places.push({ place, label: PLACE_LABELS[place], teams: [entry.name], score: entry.score });
    lastRank = entry.rank;
  }
  // A place won on time: the team just below it had the same points.
  for (const place of places) {
    const lastTeam = finalStandings.findLast((entry) => entry.rank === finalStandings.find((other) => other.name === place.teams[0])?.rank);
    const next = lastTeam ? finalStandings[finalStandings.indexOf(lastTeam) + 1] : undefined;
    if (next && next.score === place.score) place.isAheadOnTime = true;
  }
  return places;
}

/** A leaderboard line: the team's place now, how many places it moved since the last question, and the time gap when tied on points. */
export type LeaderboardRow = Standing & {
  /** Places moved since the last question: positive is up, negative down, 0 none. */
  move: number;
  /** Same points as the team above: how much slower this team was (shown as "+3.1s"). */
  behindMs: number | null;
};

/** The standings now, with each team's movement from the standings before the latest question. */
export function leaderboard(now: Standing[], before: Standing[]): LeaderboardRow[] {
  const placeBefore = new Map(before.map((entry, index) => [entry.teamId, index]));
  return now.map((entry, index) => {
    const above = now[index - 1];
    return {
      ...entry,
      move: (placeBefore.get(entry.teamId) ?? index) - index,
      behindMs: above && above.score === entry.score && above.rank !== entry.rank ? entry.timeMs - above.timeMs : null,
    };
  });
}
