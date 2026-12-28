export const GAME_PHASES = ["lobby", "question", "marking", "final", "closed"] as const;
export type GamePhase = (typeof GAME_PHASES)[number];

export type GameState = {
  phase: GamePhase;
  currentRound: number;
  shown: number;
  markedRounds: number;
};

export type HostStep = "startRound" | "revealNext" | "endRound" | "nextRound" | "finish";

type StepResult = { state: GameState } | { error: string };

const NO_ROUND = "There’s no round in progress.";
const MARK_FIRST = "Mark this round first.";

function startRound(state: GameState, roundSizes: number[]): StepResult {
  if (state.phase !== "lobby") return { error: "The game has already started." };
  if (!roundSizes.length || !roundSizes[0]) return { error: "This night has no questions to play." };
  return { state: { ...state, phase: "question", currentRound: 0, shown: 1 } };
}

function revealNext(state: GameState, size: number): StepResult {
  if (state.phase !== "question") return { error: NO_ROUND };
  if (state.shown >= size) return { error: "That was the last question in this round. End the round to mark it." };
  return { state: { ...state, shown: state.shown + 1 } };
}

function endRound(state: GameState, size: number): StepResult {
  if (state.phase !== "question") return { error: NO_ROUND };
  if (state.shown < size) return { error: "Show every question in this round before ending it." };
  return { state: { ...state, phase: "marking", markedRounds: state.currentRound + 1 } };
}

function nextRound(state: GameState, isLastRound: boolean): StepResult {
  if (state.phase !== "marking") return { error: MARK_FIRST };
  if (isLastRound) return { error: "That was the last round. Finish the quiz instead." };
  return { state: { ...state, phase: "question", currentRound: state.currentRound + 1, shown: 1 } };
}

function finish(state: GameState, isLastRound: boolean): StepResult {
  if (state.phase !== "marking") return { error: MARK_FIRST };
  if (!isLastRound) return { error: "There are rounds still to play." };
  return { state: { ...state, phase: "final" } };
}

export function advanceGame(state: GameState, step: HostStep, roundSizes: number[]): StepResult {
  const size = roundSizes[state.currentRound] ?? 0;
  const isLastRound = state.currentRound >= roundSizes.length - 1;
  switch (step) {
    case "startRound":
      return startRound(state, roundSizes);
    case "revealNext":
      return revealNext(state, size);
    case "endRound":
      return endRound(state, size);
    case "nextRound":
      return nextRound(state, isLastRound);
    case "finish":
      return finish(state, isLastRound);
  }
}

export type RevealStep = 1 | 2 | 3 | null;

export function revealError(phase: GamePhase, current: RevealStep, place: number, openDisputes: number): string | null {
  if (phase !== "final") return "Finish the quiz before revealing the winners.";
  if (openDisputes) return "Settle every flagged mark before revealing the winners.";
  if (![1, 2, 3].includes(place)) return "That place isn’t on the podium.";
  if (current !== null && place !== current - 1) return "Reveal the places in order, ending with the winner.";
  return null;
}
