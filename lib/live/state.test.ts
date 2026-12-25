import { describe, expect, it } from "vitest";
import { advanceGame, GAME_PHASES, type GameState, type HostStep, revealError } from "./state";

const state = (over: Partial<GameState> = {}): GameState => ({ phase: "lobby", currentRound: 0, shown: 0, markedRounds: 0, ...over });
const steps: HostStep[] = ["startRound", "revealNext", "endRound", "nextRound", "finish"];

describe("advanceGame edges", () => {
  it("can't move a finished or closed game at all", () => {
    for (const phase of ["final", "closed"] as const) {
      for (const step of steps) expect(advanceGame(state({ phase, shown: 1 }), step, [1])).toHaveProperty("error");
    }
  });

  it("allows only the start from the lobby", () => {
    for (const step of steps.slice(1)) expect(advanceGame(state(), step, [2])).toHaveProperty("error");
  });

  it("won't start when the first round is empty", () => {
    expect(advanceGame(state(), "startRound", [0, 3])).toHaveProperty("error");
  });

  it("plays a one question night through", () => {
    let current = state();
    for (const step of ["startRound", "endRound", "finish"] as const) {
      const result = advanceGame(current, step, [1]);
      if ("error" in result) throw new Error(result.error);
      current = result.state;
    }
    expect(current).toMatchObject({ phase: "final", markedRounds: 1 });
  });

  it("stops at the 21 question limit", () => {
    expect(advanceGame(state({ phase: "question", shown: 20 }), "revealNext", [21])).toHaveProperty("state.shown", 21);
    expect(advanceGame(state({ phase: "question", shown: 21 }), "revealNext", [21])).toHaveProperty("error");
  });
});

describe("revealError edges", () => {
  it("refuses every phase but the final one", () => {
    for (const phase of GAME_PHASES.filter((phase) => phase !== "final")) expect(revealError(phase, null, 3, 0)).not.toBeNull();
  });

  it("refuses places off the podium and going back up", () => {
    for (const place of [0, 4, 1.5, NaN]) expect(revealError("final", null, place, 0)).not.toBeNull();
    expect(revealError("final", 1, 1, 0)).not.toBeNull();
    expect(revealError("final", 2, 3, 0)).not.toBeNull();
  });
});
