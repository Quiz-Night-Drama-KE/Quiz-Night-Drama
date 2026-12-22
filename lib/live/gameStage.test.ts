import { describe, expect, it } from "vitest";
import { gameStage } from "./gameStage";

describe("gameStage", () => {
  it("names the lobby, the round and the break", () => {
    expect(gameStage("lobby", 0, 4)).toBe("Lobby");
    expect(gameStage("question", 1, 4)).toBe("Round 2 of 4");
    expect(gameStage("marking", 3, 4)).toBe("Round 4 of 4");
    expect(gameStage("final", 3, 4)).toBe("The break");
  });
});
