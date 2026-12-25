import { describe, expect, it } from "vitest";
import { markAnswer, type OpenQuestion, validAnswer } from "./answers";
import type { Question } from "@/lib/questions/types";
import { formatPin } from "@/lib/format/pin";
import { generatePin } from "./pin";
import { isMarkedCorrect, standings } from "./scoring";
import { advanceGame, type GameState } from "./state";

const lobby: GameState = { phase: "lobby", currentRound: 0, shown: 0, markedRounds: 0 };
const sizes = [2, 3];

function run(steps: Parameters<typeof advanceGame>[1][]) {
  let state = lobby;
  for (const step of steps) {
    const result = advanceGame(state, step, sizes);
    if ("error" in result) return result;
    state = result.state;
  }
  return { state };
}

describe("advanceGame", () => {
  it("plays a whole night in order", () => {
    expect(run(["startRound"])).toEqual({ state: { phase: "question", currentRound: 0, shown: 1, markedRounds: 0 } });
    expect(run(["startRound", "revealNext", "endRound"])).toEqual({ state: { phase: "marking", currentRound: 0, shown: 2, markedRounds: 1 } });
    expect(run(["startRound", "revealNext", "endRound", "nextRound", "revealNext", "revealNext", "endRound", "finish"])).toEqual({
      state: { phase: "final", currentRound: 1, shown: 3, markedRounds: 2 },
    });
  });

  it("ends a round only once every question in it has been shown", () => {
    expect(run(["startRound", "endRound"])).toEqual({ error: "Show every question in this round before ending it." });
  });

  it("stops at the end of a round", () => {
    expect(run(["startRound", "revealNext", "revealNext"])).toEqual({ error: "That was the last question in this round. End the round to mark it." });
  });

  it("requires marking before moving on, and finishing only after the last round", () => {
    expect(run(["startRound", "nextRound"])).toEqual({ error: "Mark this round first." });
    expect(run(["startRound", "revealNext", "endRound", "finish"])).toEqual({ error: "There are rounds still to play." });
    expect(run(["startRound", "revealNext", "endRound", "nextRound", "revealNext", "revealNext", "endRound", "nextRound"])).toEqual({ error: "That was the last round. Finish the quiz instead." });
    expect(run(["startRound", "startRound"])).toEqual({ error: "The game has already started." });
  });

  it("can't start a night without questions", () => {
    expect(advanceGame(lobby, "startRound", [])).toEqual({ error: "This night has no questions to play." });
  });
});

describe("scoring", () => {
  it("lets the host's override win", () => {
    expect(isMarkedCorrect({ autoCorrect: false, override: true })).toBe(true);
    expect(isMarkedCorrect({ autoCorrect: true, override: false })).toBe(false);
    expect(isMarkedCorrect({ autoCorrect: true, override: null })).toBe(true);
    expect(isMarkedCorrect(undefined)).toBe(false);
  });

  it("ranks teams, sharing ranks on ties, and counts only scored questions", () => {
    const teams = [
      { id: "a", name: "The Titans" },
      { id: "b", name: "Brainiacs" },
      { id: "c", name: "Cheetahs" },
    ];
    const right = { autoCorrect: true, override: null };
    const marks = [
      { teamId: "a", questionId: "q1", mark: right },
      { teamId: "a", questionId: "q2", mark: right },
      { teamId: "b", questionId: "q1", mark: right },
      { teamId: "c", questionId: "q1", mark: right },
      { teamId: "c", questionId: "info", mark: right },
    ];
    expect(standings(teams, marks, new Set(["q1", "q2"]))).toEqual([
      { teamId: "a", name: "The Titans", score: 2, timeMs: 0, rank: 1 },
      { teamId: "b", name: "Brainiacs", score: 1, timeMs: 0, rank: 2 },
      { teamId: "c", name: "Cheetahs", score: 1, timeMs: 0, rank: 2 },
    ]);
  });

  it("splits teams on the same points by their total time on the answers they got right", () => {
    const teams = [
      { id: "a", name: "Titans" },
      { id: "b", name: "Eagles" },
    ];
    const right = { autoCorrect: true, override: null };
    const wrong = { autoCorrect: false, override: null };
    const marks = [
      { teamId: "a", questionId: "q1", mark: right, answerMs: 9000 },
      { teamId: "b", questionId: "q1", mark: right, answerMs: 4000 },
      // A fast wrong answer adds no time: guessing quickly never helps.
      { teamId: "b", questionId: "q2", mark: wrong, answerMs: 500 },
      { teamId: "a", questionId: "q2", mark: wrong, answerMs: 20000 },
    ];
    expect(standings(teams, marks, new Set(["q1", "q2"])).map(({ name, rank, timeMs }) => [name, rank, timeMs])).toEqual([
      ["Eagles", 1, 4000],
      ["Titans", 2, 9000],
    ]);
  });

  it("never lets time beat a point", () => {
    const teams = [
      { id: "a", name: "Slow" },
      { id: "b", name: "Fast" },
    ];
    const right = { autoCorrect: true, override: null };
    const marks = [
      { teamId: "a", questionId: "q1", mark: right, answerMs: 29000 },
      { teamId: "a", questionId: "q2", mark: right, answerMs: 29000 },
      { teamId: "b", questionId: "q1", mark: right, answerMs: 1000 },
    ];
    expect(standings(teams, marks, new Set(["q1", "q2"]))[0].name).toBe("Slow");
  });
});

describe("answers", () => {
  const open = (fields: Partial<OpenQuestion>): OpenQuestion => ({ id: "q", type: "typeanswer", text: "?", body: null, options: null, items: null, unit: null, ...fields });

  it("accepts only answers that fit the question", () => {
    const button = open({ type: "button", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] });
    expect(validAnswer(button, "Nairobi")).toEqual({ value: "Nairobi" });
    expect(validAnswer(button, "Eldoret")).toBeNull();
    const checkbox = open({ type: "checkbox", options: ["Victoria", "Tana", "Turkana", "Athi"] });
    expect(validAnswer(checkbox, ["Turkana", "Victoria"])).toEqual({ value: ["Victoria", "Turkana"] });
    expect(validAnswer(checkbox, ["Nile"])).toBeNull();
    const reorder = open({ type: "reorder", items: ["Moi", "Kibaki", "Kenyatta"] });
    expect(validAnswer(reorder, ["Kenyatta", "Moi", "Kibaki"])).toEqual({ value: ["Kenyatta", "Moi", "Kibaki"] });
    expect(validAnswer(reorder, ["Kenyatta", "Kenyatta", "Kibaki"])).toBeNull();
    expect(validAnswer(open({}), "  Gidi Gidi ")).toEqual({ value: "Gidi Gidi" });
    expect(validAnswer(open({}), "")).toBeNull();
    expect(validAnswer(open({}), "x".repeat(101))).toBeNull();
    expect(validAnswer(open({ type: "info" }), "hi")).toBeNull();
    const checkin = open({ type: "info", checkinOptions: ["Loving it", "Too hard"] });
    expect(validAnswer(checkin, "Loving it")).toEqual({ value: "Loving it" });
    expect(validAnswer(checkin, "Meh")).toBeNull();
  });

  it("marks stored answers with the grading rules", () => {
    expect(markAnswer({ value: "nairobi" }, { type: "typeanswer", text: "?", answer: "Nairobi", alts: [] })).toEqual({ correct: true, isCloseMatch: false, points: 1 });
    expect(markAnswer({ value: "nairobbi" }, { type: "typeanswer", text: "?", answer: "Nairobi", alts: [] })).toEqual({ correct: false, isCloseMatch: false, points: 0 });
    expect(markAnswer({ value: "5199" }, { type: "range", text: "?", value: 5199, min: 5000, max: 5400 })).toEqual({ correct: true, isCloseMatch: false, points: 1 });
    expect(markAnswer(null, { type: "typeanswer", text: "?", answer: "Nairobi", alts: [] })).toEqual({ correct: false, isCloseMatch: false, points: 0 });
  });

  it("marks malformed stored answers wrong instead of throwing", () => {
    const wrong = { correct: false, isCloseMatch: false, points: 0 };
    const typed: Question = { type: "typeanswer", text: "?", answer: "Nairobi", alts: [] };
    const range: Question = { type: "range", text: "?", value: 5199, min: 5000, max: 5400 };
    const choice: Question = { type: "button", text: "?", options: ["A", "B"], answer: "A" };
    const multi: Question = { type: "checkbox", text: "?", options: ["A", "B", "C"], answers: ["A", "B"] };
    const order: Question = { type: "reorder", text: "?", items: ["1", "2", "3"] };
    for (const payload of [undefined, "Nairobi", 42, [], { value: 7 }, { value: { nested: true } }, { other: "Nairobi" }, { value: ["Nairobi"] }, { value: "x".repeat(2000) }]) {
      expect(markAnswer(payload, typed)).toEqual(wrong);
    }
    expect(markAnswer({ value: ["5199"] }, range)).toEqual(wrong);
    expect(markAnswer({ value: ["A"] }, choice)).toEqual(wrong);
    expect(markAnswer({ value: "A,B" }, multi)).toEqual(wrong);
    expect(markAnswer({ value: [1, 2] }, multi)).toEqual(wrong);
    expect(markAnswer({ value: "123" }, order)).toEqual(wrong);
    expect(markAnswer({ value: Array.from({ length: 50 }, () => "1") }, order)).toEqual(wrong);
    expect(markAnswer({ value: ["A", "B"] }, multi)).toEqual({ correct: true, isCloseMatch: false, points: 1 });
    expect(markAnswer({ value: ["1", "2", "3"] }, order)).toEqual({ correct: true, isCloseMatch: false, points: 1 });
  });
});

describe("pins", () => {
  it("makes 6-digit PINs and formats them in two halves", () => {
    for (let index = 0; index < 50; index++) expect(generatePin()).toMatch(/^[1-9]\d{5}$/);
    expect(formatPin("482913")).toBe("482 913");
  });
});

describe("revealError", () => {
  it("reveals the podium from the bottom up, only in the break with every flag settled", async () => {
    const { revealError } = await import("./state");
    expect(revealError("marking", null, 3, 0)).toBe("Finish the quiz before revealing the winners.");
    expect(revealError("final", null, 3, 1)).toBe("Settle every flagged mark before revealing the winners.");
    expect(revealError("final", null, 4, 0)).toBe("That place isn’t on the podium.");
    expect(revealError("final", null, 3, 0)).toBeNull();
    // With only two places on the podium, the reveal starts at the 1st runner-up.
    expect(revealError("final", null, 2, 0)).toBeNull();
    expect(revealError("final", 3, 2, 0)).toBeNull();
    expect(revealError("final", 3, 1, 0)).toBe("Reveal the places in order, ending with the winner.");
    expect(revealError("final", 1, 1, 0)).toBe("Reveal the places in order, ending with the winner.");
  });
});
