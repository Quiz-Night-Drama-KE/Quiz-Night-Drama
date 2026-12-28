import type { Question, QuestionType } from "./types";
import type { QuestionDraft } from "./draft";

export const TRUE_FALSE_OPTIONS = ["True", "False"] as const;

export type TrueFalseAnswer = (typeof TRUE_FALSE_OPTIONS)[number];

export const QUESTION_KINDS = ["button", "truefalse", "checkbox", "reorder", "range", "typeanswer", "music"] as const;

export type QuestionKind = (typeof QUESTION_KINDS)[number];

export function isTrueFalseOptions(options: readonly string[] | undefined): boolean {
  return !!options && options.length === 2 && options[0]?.trim() === TRUE_FALSE_OPTIONS[0] && options[1]?.trim() === TRUE_FALSE_OPTIONS[1];
}

export function typeOfKind(kind: QuestionKind): QuestionType {
  if (kind === "truefalse") return "button";
  return kind;
}

export function kindOfQuestion(question: Pick<Question, "type"> & { options?: readonly string[] }): QuestionKind {
  if (question.type === "button" && isTrueFalseOptions(question.options)) return "truefalse";
  return question.type;
}

export function kindOfDraft(draft: Pick<QuestionDraft, "type" | "trueFalse">): QuestionKind {
  if (draft.type === "button" && draft.trueFalse) return "truefalse";
  return draft.type;
}
