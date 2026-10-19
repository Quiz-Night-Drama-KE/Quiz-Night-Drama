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
  { type: "info", text: "Happy hour", body: "**2-for-1** till 9pm" },
  { type: "info", text: "How's it going?", body: "", checkin: { on: true, options: ["Loving it", "Too hard"] } },
  { type: "info", text: "Tonight's sponsor", body: "", image: "00000000-0000-4000-8000-000000000001/3f2b6f8e-1d2c-4b5a-9e8f-7a6b5c4d3e2f.jpg" },
];

describe("question storage", () => {
  it.each(questions.map((question) => [question.type, question] as const))("round-trips a %s question", (_type, question) => {
    expect(fromQuestionColumns(toQuestionColumns(question))).toEqual(question);
  });

  it("stores options only for Button and Checkbox, and body only for info slides", () => {
    expect(toQuestionColumns(questions[0]).options).toEqual(questions[0].type === "button" && questions[0].options);
    expect(toQuestionColumns(questions[2]).options).toBeNull();
    expect(toQuestionColumns(questions[6]).body).toBe("**2-for-1** till 9pm");
    expect(toQuestionColumns(questions[0]).body).toBeNull();
  });

  it("returns null for rows that don't make a valid question", () => {
    expect(fromQuestionColumns({ type: "button", text: "?", body: null, options: ["A", "B"], answer: { value: "A" } })).toBeNull();
    expect(fromQuestionColumns({ type: "range", text: "?", body: null, options: null, answer: { value: "tall" } })).toBeNull();
    expect(fromQuestionColumns({ type: "mystery", text: "?", body: null, options: null, answer: {} })).toBeNull();
    expect(fromQuestionColumns({ type: "typeanswer", text: "?", body: null, options: null, answer: "Nairobi" })).toBeNull();
  });
});

describe("describeAnswer", () => {
  it("writes each type's answer for the host", () => {
    expect(questions.map(describeAnswer)).toEqual([
      "Nairobi",
      "Victoria + Turkana",
      "Kenyatta → Moi → Kibaki",
      "5199 m (accepts 5000 to 5400)",
      "47 (accepts 45 to 49)",
      "Gidi Gidi Maji Maji (also Gidi Gidi)",
      "Info slide",
      "Info slide",
      "Info slide",
    ]);
  });
});
