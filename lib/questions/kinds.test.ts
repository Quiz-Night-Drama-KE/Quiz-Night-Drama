import { describe, expect, it } from "vitest";
import { draftForKind, draftFromQuestion, questionFromDraft } from "./draft";
import { isTrueFalseOptions, kindOfDraft, kindOfQuestion, QUESTION_KINDS, typeOfKind } from "./kinds";
import { questionSchema } from "./schema";
import { fromQuestionColumns, toQuestionColumns } from "./storage";
import type { Question } from "./types";
import { findQuestionProblem } from "./validate";

const trueFalse: Question = { type: "button", text: "Is the sky blue?", options: ["True", "False"], answer: "True" };

describe("question kinds", () => {
  it("stores true or false as a button question", () => {
    expect(typeOfKind("truefalse")).toBe("button");
    expect(QUESTION_KINDS.map(typeOfKind)).toEqual(["button", "button", "checkbox", "reorder", "range", "typeanswer", "music"]);
  });

  it("recognises a button question whose options are exactly True and False", () => {
    expect(kindOfQuestion(trueFalse)).toBe("truefalse");
    expect(kindOfQuestion({ type: "button", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] })).toBe("button");
    expect(kindOfQuestion({ type: "button", options: ["False", "True"] })).toBe("button");
    expect(isTrueFalseOptions(["True", "False", "Maybe"])).toBe(false);
  });
});

describe("true or false", () => {
  it("builds a button question with only True and False", () => {
    const draft = { ...draftForKind("truefalse"), text: " Is the sky blue? ", trueFalseAnswer: "True" as const };
    expect(questionFromDraft(draft)).toEqual({ question: trueFalse });
  });

  it("builds False as the answer too, keeping True first", () => {
    const draft = { ...draftForKind("truefalse"), text: "Is the sea dry?", trueFalseAnswer: "False" as const };
    expect(questionFromDraft(draft)).toEqual({ question: { type: "button", text: "Is the sea dry?", options: ["True", "False"], answer: "False" } });
  });

  it("asks for the question and then the answer", () => {
    expect(questionFromDraft(draftForKind("truefalse"))).toEqual({ problem: "Write the question." });
    expect(questionFromDraft({ ...draftForKind("truefalse"), text: "?" })).toEqual({ problem: "Pick whether the answer is True or False." });
  });

  it("opens a saved true or false question with its answer picked", () => {
    const draft = draftFromQuestion({ ...trueFalse, answer: "False" });
    expect(kindOfDraft(draft)).toBe("truefalse");
    expect(draft.trueFalseAnswer).toBe("False");
  });

  it("is accepted by validation, storage and the schema", () => {
    expect(findQuestionProblem(trueFalse)).toBe("");
    expect(findQuestionProblem({ ...trueFalse, answer: "Maybe" })).toBe("Pick whether the answer is True or False.");
    expect(questionSchema.safeParse(trueFalse).success).toBe(true);
    expect(questionSchema.safeParse({ ...trueFalse, options: ["True", "Nope"] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...trueFalse, options: ["A", "B", "C"] }).success).toBe(false);
    expect(fromQuestionColumns(toQuestionColumns(trueFalse))).toEqual(trueFalse);
  });

  it("keeps the 4-option rule for other button questions", () => {
    expect(findQuestionProblem({ type: "button", text: "?", options: ["A", "B"], answer: "A" })).toBe("Needs exactly 4 options; this has 2.");
  });
});
