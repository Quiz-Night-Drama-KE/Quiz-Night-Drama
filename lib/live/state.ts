export const GAME_PHASES = ["lobby", "question", "marking", "final", "closed"] as const;
export type GamePhase = (typeof GAME_PHASES)[number];

export type GameState = {
  phase: GamePhase;
  /** Zero-based round being played or marked. */
  currentRound: number;
  /** Questions revealed so far in the current round. */
  shown: number;
  /** Rounds marked so far. */
  markedRounds: number;
};

export type HostStep = "startRound" | "revealNext" | "endRound" | "nextRound" | "finish";

/**
 * The game's state machine. Only these steps move a game forward, so the host
 * can't skip marking or reveal past the end of a round. roundSizes is the number
 * of questions in each round.
 */
export function advanceGame(state: GameState, step: HostStep, roundSizes: number[]): { state: GameState } | { error: string } {
  const size = roundSizes[state.currentRound] ?? 0;
  const isLastRound = state.currentRound >= roundSizes.length - 1;
  switch (step) {
    case "startRound":
      if (state.phase !== "lobby") return { error: "The game has already started." };
      if (!roundSizes.length || !roundSizes[0]) return { error: "This night has no questions to play." };
      return { state: { ...state, phase: "question", currentRound: 0, shown: 1 } };
    case "revealNext":
      if (state.phase !== "question") return { error: "There’s no round in progress." };
      if (state.shown >= size) return { error: "That was the last question in this round. End the round to mark it." };
      return { state: { ...state, shown: state.shown + 1 } };
    case "endRound":
      if (state.phase !== "question") return { error: "There’s no round in progress." };
      return { state: { ...state, phase: "marking", markedRounds: state.currentRound + 1 } };
    case "nextRound":
      if (state.phase !== "marking") return { error: "Mark this round first." };
      if (isLastRound) return { error: "That was the last round. Finish the quiz instead." };
      return { state: { ...state, phase: "question", currentRound: state.currentRound + 1, shown: 1 } };
    case "finish":
      if (state.phase !== "marking") return { error: "Mark this round first." };
      if (!isLastRound) return { error: "There are rounds still to play." };
      return { state: { ...state, phase: "final" } };
  }
}
