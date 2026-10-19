import { describe, expect, it } from "vitest";
import { emptyDraft } from "@/lib/questions/draft";
import { mergeSuggestion } from "./editorSuggestion";
import type { QuestionSpec } from "./questionSpec";

const spec = (fields: Partial<QuestionSpec>): QuestionSpec => ({
  type: "button",
  question: "",
  options: [],
  answer: "",
  answers: [],
  items: [],
  value: null,
  min: null,
  max: null,
  unit: "",
  alternatives: [],
  ...fields,
});

describe("mergeSuggestion", () => {
  it("fills only the wrong answers for the wrong-answers task", () => {
    const draft = { ...emptyDraft("button"), text: "Capital of Kenya?", correct: "Nairobi" };
    const merged = mergeSuggestion(draft, spec({ question: "Something else?", answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] }), "wrong");
    expect(merged).toMatchObject({ text: "Capital of Kenya?", correct: "Nairobi", wrong: ["Mombasa", "Kisumu", "Nakuru"] });
  });

  it("autocompletes empty parts and keeps what the host wrote", () => {
    const draft = { ...emptyDraft("button"), text: "Capital of Kenya?", wrong: ["Mombasa", "", ""] as [string, string, string] };
    const merged = mergeSuggestion(draft, spec({ question: "What is Kenya's capital?", answer: "Nairobi", options: ["Nairobi", "Eldoret", "Kisumu", "Nakuru"] }), "all");
    expect(merged).toMatchObject({ text: "Capital of Kenya?", correct: "Nairobi", wrong: ["Mombasa", "Eldoret", "Kisumu"] });
  });

  it("replaces the question for the question task, filling a missing answer", () => {
    const merged = mergeSuggestion(emptyDraft("typeanswer"), spec({ type: "typeanswer", question: "Who sang Unbwogable?", answer: "Gidi Gidi Maji Maji" }), "question");
    expect(merged).toMatchObject({ text: "Who sang Unbwogable?", correct: "Gidi Gidi Maji Maji" });
  });

  it("fills a range and keeps the host's unit", () => {
    const draft = { ...emptyDraft("range"), text: "Height of Mt Kenya?", unit: "metres" };
    expect(mergeSuggestion(draft, spec({ type: "range", value: 5199, min: 5000, max: 5400, unit: "m" }), "correct")).toMatchObject({
      value: "5199",
      min: "5000",
      max: "5400",
      unit: "metres",
    });
  });

  it("fills empty checkbox options with their correct marks", () => {
    const draft = emptyDraft("checkbox");
    draft.checkboxOptions[0] = { text: "Victoria", isCorrect: true };
    const merged = mergeSuggestion(draft, spec({ type: "checkbox", options: ["Victoria", "Turkana", "Tana", "Athi"], answers: ["Victoria", "Turkana"] }), "options");
    expect(merged.checkboxOptions).toEqual([
      { text: "Victoria", isCorrect: true },
      { text: "Turkana", isCorrect: true },
      { text: "Tana", isCorrect: false },
      { text: "Athi", isCorrect: false },
    ]);
  });

  it("sets reorder items and accepted alternatives", () => {
    expect(mergeSuggestion(emptyDraft("reorder"), spec({ type: "reorder", items: ["Kenyatta", "Moi", "Kibaki"] }), "items").items).toEqual(["Kenyatta", "Moi", "Kibaki", ""]);
    const typed = { ...emptyDraft("typeanswer"), correct: "Nairobi" };
    expect(mergeSuggestion(typed, spec({ type: "typeanswer", alternatives: ["nairobi", "Nai", "The Green City in the Sun"] }), "alternatives").alts).toEqual([
      "Nai",
      "The Green City in the Sun",
    ]);
  });
});
