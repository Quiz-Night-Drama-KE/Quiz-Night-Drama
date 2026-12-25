import { type Mark, pointsFor } from "./marks";

export * from "./marks";
export * from "./podium";
export * from "./roundResults";

/** timeMs: the team's total answer time on questions it scored on; it breaks ties on points. */
export type Standing = { teamId: string; name: string; score: number; timeMs: number; rank: number };

/** What the database sums for a team: points and total answer time on the answers that scored. */
export type TeamTotals = { teamId: string; score: number; timeMs: number };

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
  return rankTeams(teams, new Map([...totals].map(([teamId, total]) => [teamId, { teamId, ...total }])));
}

/** The same ranking from totals the database already summed (`game_standings`), so no answers are added up in code. */
export function standingsFromTotals(teams: { id: string; name: string }[], totals: TeamTotals[]): Standing[] {
  return rankTeams(teams, new Map(totals.map((total) => [total.teamId, total])));
}

function rankTeams(teams: { id: string; name: string }[], totals: Map<string, TeamTotals>): Standing[] {
  const entries = teams.map((team) => ({ teamId: team.id, name: team.name, score: totals.get(team.id)?.score ?? 0, timeMs: totals.get(team.id)?.timeMs ?? 0 }));
  const order = (a: (typeof entries)[number], b: (typeof entries)[number]) => b.score - a.score || a.timeMs - b.timeMs;
  const sorted = [...entries].sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => order(other, entry) === 0) + 1 }));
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
