import { describe, expect, it } from "vitest";
import { draftFromSpec, type QuestionSpec, questionFromSpec } from "./questionSpec";

const blank: QuestionSpec = { type: "typeanswer", question: "", options: [], answer: "", answers: [], items: [], value: null, min: null, max: null, unit: "", alternatives: [] };

describe("questionFromSpec", () => {
  it("builds a Button question, matching the answer to an option loosely", () => {
    expect(questionFromSpec({ ...blank, type: "button", question: "Longest river?", options: ["Nile", "Tana", "Athi", "Congo"], answer: "the nile" })).toEqual({
      type: "button",
      text: "Longest river?",
      options: ["Nile", "Tana", "Athi", "Congo"],
      answer: "Nile",
    });
  });

  it("builds Checkbox, Reorder, Range and Type answer questions", () => {
    expect(questionFromSpec({ ...blank, type: "checkbox", question: "Lakes?", options: ["Victoria", "Tana", "Turkana", "Athi"], answers: ["Victoria", "Turkana"] })).toMatchObject({
      answers: ["Victoria", "Turkana"],
    });
    expect(questionFromSpec({ ...blank, type: "reorder", question: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] })).toMatchObject({ items: ["Kenyatta", "Moi", "Kibaki"] });
    expect(questionFromSpec({ ...blank, type: "range", question: "Counties?", value: 47, min: 45, max: 49 })).toEqual({ type: "range", text: "Counties?", value: 47, min: 45, max: 49 });
    expect(questionFromSpec({ ...blank, question: "Capital?", answer: "Nairobi", alternatives: ["nairobi", "Nai"] })).toEqual({
      type: "typeanswer",
      text: "Capital?",
      answer: "Nairobi",
      alts: ["Nai"],
    });
  });

  it("keeps an exact number as an exact answer (a year or a count), with no range", () => {
    expect(questionFromSpec({ ...blank, type: "range", question: "Released?", value: 2020 })).toMatchObject({ type: "range", value: 2020, min: 2020, max: 2020 });
  });

  it("rejects questions that break a rule", () => {
    expect(questionFromSpec({ ...blank, type: "button", question: "?", options: ["A", "B", "C"], answer: "A" })).toBeNull();
    expect(questionFromSpec({ ...blank, type: "button", question: "?", options: ["A", "B", "C", "D"], answer: "E" })).toBeNull();
    expect(questionFromSpec({ ...blank, type: "range", question: "?", value: 10, min: 20, max: 30 })).toBeNull();

    expect(questionFromSpec({ ...blank, question: "", answer: "x" })).toBeNull();
  });

  it("keeps an incomplete draft for the editor to show", () => {
    expect(draftFromSpec({ ...blank, type: "button", question: "Capital?", answer: "Nairobi" })).toEqual({ type: "button", text: "Capital?", options: [], answer: "Nairobi" });
  });
});
