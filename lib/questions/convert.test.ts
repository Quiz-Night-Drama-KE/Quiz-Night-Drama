import { describe, expect, it } from "vitest";
import { type AttentionField, convertDraft } from "./convert";
import { emptyDraft, type QuestionDraft } from "./draft";
import { QUESTION_TYPES, type QuestionType } from "./types";

const withFields = (type: QuestionType, fields: Partial<QuestionDraft>): QuestionDraft => ({ ...emptyDraft(type), text: "Mt Kenya is how tall, in metres?", ...fields });

const button = withFields("button", { correct: "5199", wrong: ["4000", "6000", "3000"] });
const checkbox = withFields("checkbox", {
  checkboxOptions: [
    { text: "Victoria", isCorrect: true },
    { text: "Tana", isCorrect: false },
    { text: "Turkana", isCorrect: true },
    { text: "Athi", isCorrect: false },
  ],
});
const singleCheckbox = withFields("checkbox", {
  checkboxOptions: [
    { text: "Nairobi", isCorrect: false },
    { text: "Mombasa", isCorrect: false },
    { text: "Kisumu", isCorrect: true },
    { text: "Nakuru", isCorrect: false },
  ],
});
const typeanswer = withFields("typeanswer", { correct: "Nairobi", alts: ["Nai"] });
const range = withFields("range", { value: "5199", min: "5000", max: "5400", unit: "m" });
const reorder = withFields("reorder", { items: ["First", "Second", "Third", ""] });
const music = withFields("music", { musicLink: "https://youtu.be/dQw4w9WgXcQ", song: "Unbwogable", songAlts: ["Unbwogable!"] });
const info = withFields("info", { body: "Happy hour till 9", checkinOn: true });
const SOURCES: Record<QuestionType, QuestionDraft> = { button, checkbox, typeanswer, range, reorder, music, info };

const fields = (draft: QuestionDraft, from: QuestionDraft) => convertDraft(from, draft.type).attention.map((entry) => entry.field);

describe("convertDraft", () => {
  for (const from of QUESTION_TYPES) {
    for (const to of QUESTION_TYPES) {
      if (from === to) continue;
      it(`${from} to ${to}: keeps the text and yields a draft of the new type`, () => {
        const result = convertDraft(SOURCES[from], to);
        expect(result.draft.type).toBe(to);
        expect(result.draft.text).toBe(SOURCES[from].text);
        // Nothing is invented: every part named is one of the editor's parts.
        const parts: AttentionField[] = ["correct", "wrong", "options", "value", "range", "items"];
        for (const entry of result.attention) {
          expect(parts).toContain(entry.field);
          expect(entry.message).not.toBe("");
        }
        // One note per part.
        expect(new Set(result.attention.map((entry) => entry.field)).size).toBe(result.attention.length);
      });
    }
  }

  it("returns the same draft when the type doesn't change", () => {
    expect(convertDraft(button, "button")).toEqual({ draft: button, attention: [] });
  });

  it("button to type answer: the correct option becomes the answer and the others go", () => {
    const { draft, attention } = convertDraft(button, "typeanswer");
    expect(draft).toMatchObject({ type: "typeanswer", correct: "5199", alts: [""] });
    expect(attention).toEqual([]);
  });

  it("type answer to button: the answer is the correct option and the other slots are flagged", () => {
    const { draft, attention } = convertDraft(typeanswer, "button");
    expect(draft).toMatchObject({ type: "button", correct: "Nairobi", wrong: ["", "", ""] });
    expect(attention.map((entry) => entry.field)).toEqual(["wrong"]);
  });

  it("button to checkbox: options are kept with the correct one marked", () => {
    const { draft, attention } = convertDraft(button, "checkbox");
    expect(draft.checkboxOptions).toEqual([
      { text: "5199", isCorrect: true },
      { text: "4000", isCorrect: false },
      { text: "6000", isCorrect: false },
      { text: "3000", isCorrect: false },
    ]);
    expect(attention).toEqual([]);
  });

  it("checkbox with one correct option to button: that option is correct, the rest wrong", () => {
    const { draft, attention } = convertDraft(singleCheckbox, "button");
    expect(draft).toMatchObject({ correct: "Kisumu", wrong: ["Nairobi", "Mombasa", "Nakuru"] });
    expect(attention).toEqual([]);
  });

  it("checkbox with several correct options to button: asks the host to pick the one", () => {
    const { draft, attention } = convertDraft(checkbox, "button");
    expect(draft).toMatchObject({ correct: "Victoria", wrong: ["Tana", "Turkana", "Athi"] });
    expect(attention).toEqual([{ field: "correct", message: expect.stringMatching(/Pick the one correct option/) }]);
  });

  it("checkbox to type answer: the first correct option is the answer and other correct ones are also accepted", () => {
    expect(convertDraft(checkbox, "typeanswer").draft).toMatchObject({ correct: "Victoria", alts: ["Turkana"] });
    expect(convertDraft(singleCheckbox, "typeanswer").draft).toMatchObject({ correct: "Kisumu", alts: [""] });
  });

  it("type answer to checkbox: the answer is the first, correct option; the rest are flagged", () => {
    const { draft, attention } = convertDraft(typeanswer, "checkbox");
    expect(draft.checkboxOptions[0]).toEqual({ text: "Nairobi", isCorrect: true });
    expect(draft.checkboxOptions.slice(1).every((option) => !option.text && !option.isCorrect)).toBe(true);
    expect(attention.map((entry) => entry.field)).toEqual(["options"]);
  });

  it("a numeric answer becomes a range's value, with the range left empty (exact) and nothing to flag", () => {
    for (const source of [button, withFields("typeanswer", { correct: "1,200" })]) {
      const { draft, attention } = convertDraft(source, "range");
      expect(draft).toMatchObject({ type: "range", value: source.correct, min: "", max: "" });
      expect(attention.map((entry) => entry.field)).toEqual([]);
    }
    expect(convertDraft(withFields("checkbox", { checkboxOptions: [{ text: "42", isCorrect: true }, ...checkbox.checkboxOptions.slice(1)] }), "range").draft.value).toBe("42");
  });

  it("a non-numeric answer leaves the range's value empty and flagged", () => {
    for (const source of [typeanswer, withFields("typeanswer", { correct: "12 Angry Men" })]) {
      const { draft, attention } = convertDraft(source, "range");
      expect(draft.value).toBe("");
      expect(attention.map((entry) => entry.field)).toEqual(["value"]);
    }
  });

  it("range to type answer: the value becomes the answer as text", () => {
    const { draft, attention } = convertDraft(range, "typeanswer");
    expect(draft).toMatchObject({ type: "typeanswer", correct: "5199" });
    expect(attention).toEqual([]);
  });

  it("range to button: the value is the correct option", () => {
    expect(convertDraft(range, "button").draft.correct).toBe("5199");
  });

  it("button or checkbox to reorder: items are seeded from the options and flagged to check the order", () => {
    const fromButton = convertDraft(button, "reorder");
    expect(fromButton.draft.items).toEqual(["5199", "4000", "6000", "3000"]);
    expect(fromButton.attention.map((entry) => entry.field)).toEqual(["items"]);
    expect(convertDraft(checkbox, "reorder").draft.items).toEqual(["Victoria", "Tana", "Turkana", "Athi"]);
  });

  it("other types to reorder: items are empty and flagged", () => {
    for (const source of [typeanswer, range, info]) {
      const { draft, attention } = convertDraft(source, "reorder");
      expect(draft.items).toEqual(["", "", "", ""]);
      expect(attention.map((entry) => entry.field)).toEqual(["items"]);
    }
  });

  it("reorder to button: items become options and the host picks the correct one", () => {
    const { draft, attention } = convertDraft(withFields("reorder", { items: ["A", "B", "C", "D"] }), "button");
    expect(draft).toMatchObject({ correct: "A", wrong: ["B", "C", "D"] });
    expect(attention.map((entry) => entry.field)).toEqual(["correct"]);
  });

  it("reorder to checkbox: items become options with none marked correct, flagged", () => {
    const { draft, attention } = convertDraft(withFields("reorder", { items: ["A", "B", "C", "D"] }), "checkbox");
    expect(draft.checkboxOptions.map((option) => option.text)).toEqual(["A", "B", "C", "D"]);
    expect(draft.checkboxOptions.some((option) => option.isCorrect)).toBe(false);
    expect(attention.map((entry) => entry.field)).toEqual(["options"]);
  });

  it("anything to an info slide keeps the text as the title", () => {
    for (const from of QUESTION_TYPES.filter((type) => type !== "info")) {
      const { draft, attention } = convertDraft(SOURCES[from], "info");
      expect(draft).toMatchObject({ type: "info", text: SOURCES[from].text, body: "", checkinOn: false });
      expect(attention).toEqual([]);
    }
  });

  it("an info slide to a question keeps the title as the question and flags the answer", () => {
    expect(fields(withFields("typeanswer", {}), info)).toEqual(["correct"]);
  });

  it("a draft with only its text written is converted without flags", () => {
    for (const to of QUESTION_TYPES.filter((type) => type !== "button")) {
      const result = convertDraft(withFields("button", {}), to);
      expect(result.attention).toEqual([]);
      expect(result.draft.text).toBe("Mt Kenya is how tall, in metres?");
    }
  });

  it("true or false to another type carries the picked answer like a button's correct option", () => {
    const trueFalse = { ...withFields("button", {}), trueFalse: true, trueFalseAnswer: "False" as const };
    const { draft } = convertDraft(trueFalse, "typeanswer");
    expect(draft).toMatchObject({ type: "typeanswer", correct: "False", trueFalse: false });
    expect(convertDraft(trueFalse, "checkbox").draft.checkboxOptions.map((option) => option.text)).toEqual(["False", "True", "", ""]);
  });

  it("true or false with no answer picked converts without flags", () => {
    const trueFalse = { ...withFields("button", {}), trueFalse: true };
    expect(convertDraft(trueFalse, "range").attention).toEqual([]);
  });
});
