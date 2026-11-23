import type { Question, QuestionType } from "./types";
import type { QuestionDraft } from "./draft";

/** The two options of a true or false question, in the order teams see them. */
export const TRUE_FALSE_OPTIONS = ["True", "False"] as const;

export type TrueFalseAnswer = (typeof TRUE_FALSE_OPTIONS)[number];

/**
 * What the host picks in the editor. "True or false" and "Poll" are quick starts, not stored
 * types: a true or false question is a button question with only True and False, and a poll is
 * an info slide with its check-in on.
 */
export const QUESTION_KINDS = ["button", "truefalse", "checkbox", "reorder", "range", "typeanswer", "music", "info", "poll"] as const;

export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** Whether a list of options is exactly True and False. */
export function isTrueFalseOptions(options: readonly string[] | undefined): boolean {
  return !!options && options.length === 2 && options[0]?.trim() === TRUE_FALSE_OPTIONS[0] && options[1]?.trim() === TRUE_FALSE_OPTIONS[1];
}

/** The question type a kind is stored as. */
export function typeOfKind(kind: QuestionKind): QuestionType {
  if (kind === "truefalse") return "button";
  if (kind === "poll") return "info";
  return kind;
}

/** How a stored question is presented: a True/False button question is "True or false", an info slide with a check-in is a "Poll". */
export function kindOfQuestion(question: Pick<Question, "type"> & { options?: readonly string[]; checkin?: { on: boolean } | null }): QuestionKind {
  if (question.type === "button" && isTrueFalseOptions(question.options)) return "truefalse";
  if (question.type === "info" && question.checkin?.on) return "poll";
  return question.type;
}

/** Same as {@link kindOfQuestion}, for a question the host is still writing. */
export function kindOfDraft(draft: Pick<QuestionDraft, "type" | "trueFalse" | "checkinOn">): QuestionKind {
  if (draft.type === "button" && draft.trueFalse) return "truefalse";
  if (draft.type === "info" && draft.checkinOn) return "poll";
  return draft.type;
}
