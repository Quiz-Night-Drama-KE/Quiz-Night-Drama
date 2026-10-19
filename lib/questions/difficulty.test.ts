import { describe, expect, it } from "vitest";
import { measuredDifficulty } from "./difficulty";

describe("measuredDifficulty", () => {
  it("needs at least 3 answers", () => {
    expect(measuredDifficulty(2, 2)).toBeNull();
    expect(measuredDifficulty(0, 0)).toBeNull();
  });

  it("uses the 70% and 40% thresholds", () => {
    expect(measuredDifficulty(10, 7)).toEqual({ level: "easy", percentCorrect: 70 });
    expect(measuredDifficulty(10, 6)).toEqual({ level: "medium", percentCorrect: 60 });
    expect(measuredDifficulty(10, 4)).toEqual({ level: "medium", percentCorrect: 40 });
    expect(measuredDifficulty(10, 3)).toEqual({ level: "hard", percentCorrect: 30 });
  });
});
