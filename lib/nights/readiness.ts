export type RoundProgress = { plannedCount: number; questionCount: number };

export type NightReadiness = {
  plannedCount: number;
  questionCount: number;
  pendingCount: number;
  /** Rounds with fewer questions than planned. */
  shortRoundCount: number;
  /** Why the night can't go live yet, or "" when it can. */
  blocker: string;
  /** A short label for night cards. */
  label: string;
  labelTone: "neutral" | "warning" | "success";
};

/** Whether a draft night is ready to go live, and what to do next if not. */
export function nightReadiness(rounds: RoundProgress[], pendingCount: number): NightReadiness {
  const plannedCount = rounds.reduce((sum, round) => sum + round.plannedCount, 0);
  const questionCount = rounds.reduce((sum, round) => sum + round.questionCount, 0);
  const shortRoundCount = rounds.filter((round) => round.questionCount < round.plannedCount).length;
  const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

  const findBlocker = (): string => {
    if (!rounds.length) return "Add a round to get started.";
    if (!questionCount) return "Add questions to your rounds.";
    if (pendingCount) return `Review ${plural(pendingCount, "question")} before making it live.`;
    return "";
  };
  const blocker = findBlocker();

  const base = { plannedCount, questionCount, pendingCount, shortRoundCount, blocker };
  if (!rounds.length) return { ...base, label: "No rounds yet", labelTone: "neutral" };
  if (questionCount < plannedCount) return { ...base, label: `${questionCount} of ${plural(plannedCount, "question")}`, labelTone: "neutral" };
  if (pendingCount) return { ...base, label: `${pendingCount} to review`, labelTone: "warning" };
  return { ...base, label: "Ready to go live", labelTone: "success" };
}
