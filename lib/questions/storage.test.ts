import { describe, expect, it } from "vitest";
import { describeAnswer, fromQuestionColumns, toQuestionColumns } from "./storage";
import type { Question } from "./types";

const questions: Question[] = [
  { type: "button", text: "Capital?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" },
  { type: "checkbox", text: "Lakes?", options: ["Victoria", "Turkana", "Tana", "Athi"], answers: ["Victoria", "Turkana"] },
  { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] },
  { type: "range", text: "Height of Mt Kenya?", value: 5199, min: 5000, max: 5400, unit: "m" },
  { type: "range", text: "Counties?", value: 47, min: 45, max: 49 },
  { type: "typeanswer", text: "Duo?", answer: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi"] },
];

describe("question storage", () => {
  it.each(questions.map((question) => [question.type, question] as const))("round-trips a %s question", (_type, question) => {
    expect(fromQuestionColumns(toQuestionColumns(question))).toEqual(question);
  });

  it("stores options only for Button and Checkbox, and never a body", () => {
    expect(toQuestionColumns(questions[0]).options).toEqual(questions[0].type === "button" && questions[0].options);
    expect(toQuestionColumns(questions[2]).options).toBeNull();
    expect(questions.every((question) => toQuestionColumns(question).body === null)).toBe(true);
  });

  it("returns null for rows that don't make a valid question", () => {
    expect(fromQuestionColumns({ type: "button", text: "?", body: null, options: ["A", "B"], answer: { value: "A" } })).toBeNull();
    expect(fromQuestionColumns({ type: "range", text: "?", body: null, options: null, answer: { value: "tall" } })).toBeNull();
    expect(fromQuestionColumns({ type: "mystery", text: "?", body: null, options: null, answer: {} })).toBeNull();
    // Info slides and polls were removed: an old row reads as no question.
    expect(fromQuestionColumns({ type: "info", text: "Happy hour", body: "2-for-1", options: null, answer: {} })).toBeNull();
    expect(fromQuestionColumns({ type: "typeanswer", text: "?", body: null, options: null, answer: "Nairobi" })).toBeNull();
  });
});

describe("describeAnswer", () => {
  it("writes each type's answer for the host", () => {
    expect(questions.map(describeAnswer)).toEqual([
      "Nairobi",
      "Victoria + Turkana",
      "Kenyatta → Moi → Kibaki",
      "5199 m (accepts 5000–5400)",
      "47 (accepts 45–49)",
      "Gidi Gidi Maji Maji (also Gidi Gidi)",
    ]);
  });
});
