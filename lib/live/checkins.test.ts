import { describe, expect, it } from "vitest";
import { CHECKINS, checkinFor } from "./checkins";

describe("checkins", () => {
  it("each has a question and exactly 4 answers", () => {
    for (const checkin of CHECKINS) {
      expect(checkin.question.trim()).not.toBe("");
      expect(new Set(checkin.answers).size).toBe(4);
    }
  });

  it("never repeats within a night, and picks the same one on every screen", () => {
    const breaks = Array.from({ length: CHECKINS.length }, (_, round) => checkinFor("game-1", round).question);
    expect(new Set(breaks).size).toBe(CHECKINS.length);
    expect(checkinFor("game-1", 2)).toBe(checkinFor("game-1", 2));
  });

  it("varies from game to game", () => {
    const firsts = new Set(["a", "b", "c", "d", "e", "f"].map((id) => checkinFor(`game-${id}`, 0).question));
    expect(firsts.size).toBeGreaterThan(1);
  });
});
