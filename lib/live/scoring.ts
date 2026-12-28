import { type Mark, pointsFor } from "./marks";

export * from "./marks";
export * from "./podium";
export * from "./roundResults";

export type Standing = { teamId: string; name: string; score: number; timeMs: number; rank: number };

export type TeamTotals = { teamId: string; score: number; timeMs: number };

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

export function standingsFromTotals(teams: { id: string; name: string }[], totals: TeamTotals[]): Standing[] {
  return rankTeams(teams, new Map(totals.map((total) => [total.teamId, total])));
}

function rankTeams(teams: { id: string; name: string }[], totals: Map<string, TeamTotals>): Standing[] {
  const entries = teams.map((team) => ({ teamId: team.id, name: team.name, score: totals.get(team.id)?.score ?? 0, timeMs: totals.get(team.id)?.timeMs ?? 0 }));
  const order = (a: (typeof entries)[number], b: (typeof entries)[number]) => b.score - a.score || a.timeMs - b.timeMs;
  const sorted = [...entries].sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => order(other, entry) === 0) + 1 }));
}

export type LeaderboardRow = Standing & {
  move: number;
  behindMs: number | null;
};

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
