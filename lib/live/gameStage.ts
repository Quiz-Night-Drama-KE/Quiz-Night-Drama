/** A game's stage in a few words, for the header: "Lobby", "Round 2 of 4" or "The break". */
export function gameStage(phase: string, currentRound: number, roundCount: number): string {
  if (phase === "lobby") return "Lobby";
  if (phase === "final") return "The break";
  return roundCount ? `Round ${currentRound + 1} of ${roundCount}` : "Playing";
}
