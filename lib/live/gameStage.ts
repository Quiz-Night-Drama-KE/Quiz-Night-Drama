export function gameStage(phase: string, currentRound: number, roundCount: number): string {
  if (phase === "lobby") return "Lobby";
  if (phase === "final") return "The break";
  return roundCount ? `Round ${currentRound + 1} of ${roundCount}` : "Playing";
}
