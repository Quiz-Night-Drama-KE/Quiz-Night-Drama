export type Mark = { autoCorrect: boolean | null; override: boolean | null };

/** The host's override wins; otherwise the automatic mark. Unmarked counts as wrong. */
export function isMarkedCorrect(mark: Mark | undefined): boolean {
  if (!mark) return false;
  return mark.override ?? mark.autoCorrect ?? false;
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
    if (scoredQuestionIds.has(questionId) && isMarkedCorrect(mark) && scores.has(teamId)) {
      scores.set(teamId, (scores.get(teamId) ?? 0) + 1);
    }
  }
  const sorted = teams
    .map((team) => ({ teamId: team.id, name: team.name, score: scores.get(team.id) ?? 0 }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return sorted.map((entry) => ({ ...entry, rank: sorted.findIndex((other) => other.score === entry.score) + 1 }));
}
