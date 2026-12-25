import { describe, expect, it } from "vitest";
import type { Question } from "@/lib/questions/types";
import { markAnswer, type OpenQuestion, validAnswer } from "./answers";

const open = (over: Partial<OpenQuestion>): OpenQuestion => ({ id: "q", type: "button", text: "?", body: null, options: ["A", "B", "C", "D"], items: null, unit: null, ...over });
const junk = [undefined, null, 0, true, {}, [], ""];

describe("validAnswer payload edges", () => {
  it("rejects empty and wrong-typed values for every answerable type", () => {
    const questions = [
      open({}),
      open({ type: "typeanswer" }),
      open({ type: "range" }),
      open({ type: "reorder", items: ["x", "y"] }),
      open({ type: "music" }),
      open({ type: "info", checkinOptions: ["Yes"] }),
    ];
    for (const question of questions) for (const value of junk) expect(validAnswer(question, value)).toBeNull();
  });

  it("accepts typed answers up to 100 characters after trimming, not 101", () => {
    const question = open({ type: "typeanswer" });
    expect(validAnswer(question, `  ${"a".repeat(100)}  `)).toEqual({ value: "a".repeat(100) });
    expect(validAnswer(question, "a".repeat(101))).toBeNull();
    expect(validAnswer(question, "   ")).toBeNull();
    expect(validAnswer(question, "=1+1 🎉")).toEqual({ value: "=1+1 🎉" });
  });

  it("stores checkbox choices once each, in the question's order", () => {
    const question = open({ type: "checkbox" });
    expect(validAnswer(question, ["C", "A", "A"])).toEqual({ value: ["A", "C"] });
    expect(validAnswer(question, ["A", "E"])).toBeNull();
    expect(validAnswer(question, ["A", "A", "A", "A", "A"])).toBeNull();
  });

  it("needs every reorder item exactly once", () => {
    const question = open({ type: "reorder", items: ["x", "y", "z"] });
    expect(validAnswer(question, ["z", "y", "x"])).toEqual({ value: ["z", "y", "x"] });
    expect(validAnswer(question, ["x", "x", "y"])).toBeNull();
    expect(validAnswer(question, ["x", "y"])).toBeNull();
  });

  it("takes either half of a music answer but not neither or three", () => {
    const question = open({ type: "music" });
    expect(validAnswer(question, ["", " Sauti Sol "])).toEqual({ value: ["", "Sauti Sol"] });
    expect(validAnswer(question, [" ", ""])).toBeNull();
    expect(validAnswer(question, ["a", "b", "c"])).toBeNull();
  });
});

describe("markAnswer with hostile stored payloads", () => {
  const typed: Question = { type: "typeanswer", text: "?", answer: "Kenya", alts: [] };

  it("marks them wrong without throwing", () => {
    for (const payload of [null, undefined, "Kenya", 7, [], { value: null }, { value: ["Kenya"] }, { value: "K".repeat(10_000) }]) {
      expect(markAnswer(payload, typed)).toEqual({ correct: false, isCloseMatch: false, points: 0 });
    }
  });

  it("marks a well formed one", () => {
    expect(markAnswer({ value: "kenya" }, typed)).toEqual({ correct: true, isCloseMatch: false, points: 1 });
  });
});
