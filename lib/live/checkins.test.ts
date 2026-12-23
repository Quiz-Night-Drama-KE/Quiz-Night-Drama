import { describe, expect, it } from "vitest";
import { PLAYFUL_CHECKINS, WORKPLACE_CHECKINS } from "./checkinSets";
import { builtInCheckin, checkinFor, gameCheckin, nightCheckins, readCheckin } from "./checkins";

const custom = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] as [string, string, string, string] };

describe("checkins", () => {
  it("each built-in has a question and exactly 4 different answers", () => {
    for (const checkin of [...PLAYFUL_CHECKINS, ...WORKPLACE_CHECKINS]) {
      expect(checkin.question.trim()).not.toBe("");
      expect(new Set(checkin.answers).size).toBe(4);
    }
  });

  it("never repeats within a night, and picks the same one on every screen", () => {
    const breaks = Array.from({ length: PLAYFUL_CHECKINS.length }, (_, round) => checkinFor("game-1", round).question);
    expect(new Set(breaks).size).toBe(PLAYFUL_CHECKINS.length);
    expect(checkinFor("game-1", 2)).toBe(checkinFor("game-1", 2));
  });

  it("varies from night to night", () => {
    const firsts = new Set(["a", "b", "c", "d", "e", "f"].map((id) => builtInCheckin("workplace", `night-${id}`, 0).question));
    expect(firsts.size).toBeGreaterThan(1);
  });

  it("uses the night's tone, keeps a round's own check-in, and has none when they're off", () => {
    const workplace = nightCheckins("night-1", "workplace", [null, custom]);
    expect(WORKPLACE_CHECKINS).toContain(workplace[0]);
    expect(workplace[1]).toEqual(custom);
    expect(nightCheckins("night-1", "none", [null, custom])).toEqual([null, null]);
  });

  it("reads a game's frozen list, falling back to the playful set for older games", () => {
    expect(gameCheckin({ id: "g", checkins: [custom, null] }, 0)).toEqual(custom);
    expect(gameCheckin({ id: "g", checkins: [custom, null] }, 1)).toBeNull();
    expect(gameCheckin({ id: "g", checkins: null }, 1)).toEqual(checkinFor("g", 1));
  });

  it("refuses a stored check-in without 4 answers", () => {
    expect(readCheckin({ question: "Hi?", answers: ["a", "b"] })).toBeNull();
    expect(readCheckin(custom)).toEqual(custom);
  });
});
