import { describe, expect, it } from "vitest";
import type { HostGame } from "../queries";
import { needsALook } from "./needsALook";

type Item = HostGame["rounds"][number]["questions"][number];
const typed = { id: "q1", position: 0, question: { type: "typeanswer", text: "Capital?", answer: "Nairobi", alts: [] } } as unknown as Item;
const picked = { id: "q2", position: 1, question: { type: "button", text: "River?", options: ["Tana", "Athi"], answer: "Tana" } } as unknown as Item;
const teams = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
const answers = (value: unknown, autoCorrect: boolean, isCloseMatch = false) => () => ({ teamId: "a", questionId: "q1", payload: { value }, autoCorrect, override: null, isCloseMatch });

describe("needsALook", () => {
  it("opens a typed question where a filled-in answer was marked wrong", () => {
    expect(needsALook(typed, teams, answers("Nairobbi", false) as never)).toBe(true);
  });

  it("opens one let through as a close match", () => {
    expect(needsALook(typed, teams, answers("Nairobbi", true, true) as never)).toBe(true);
  });

  it("leaves blanks, right answers and picked answers closed", () => {
    expect(needsALook(typed, teams, answers("", false) as never)).toBe(false);
    expect(needsALook(typed, teams, answers("Nairobi", true) as never)).toBe(false);
    expect(needsALook(picked, teams, answers("Athi", false) as never)).toBe(false);
  });
});
