import { isTrueFalseOptions } from "./kinds";
import { normalizeAnswer } from "./normalize";
import type { QuestionDraft } from "./types";

const trimmed = (values: string[] | undefined): string[] => (values ?? []).map((value) => String(value).trim());

function findTrueFalseProblem(question: QuestionDraft): string {
  return question.answer === "True" || question.answer === "False" ? "" : "Pick whether the answer is True or False.";
}

function findChoiceProblem(question: QuestionDraft): string {
  if (question.type === "button" && isTrueFalseOptions(question.options)) return findTrueFalseProblem(question);
  const options = trimmed(question.options);
  if (options.length !== 4 || options.some((option) => !option)) {
    return `Needs exactly 4 options; this has ${options.filter(Boolean).length}.`;
  }
  if (new Set(options.map(normalizeAnswer)).size !== 4) {
    return "Two of the options are the same.";
  }
  if (question.type === "button") {
    if (!question.answer) return "Pick the correct option.";
    if (!options.includes(question.answer)) return "The answer isn’t one of the 4 options.";
    return "";
  }
  const answers = question.answers ?? [];
  if (!answers.length) return "Tick at least one correct option.";
  if (answers.some((answer) => !options.includes(answer))) return "A correct answer isn’t one of the options.";
  return "";
}

function findReorderProblem(question: QuestionDraft): string {
  const items = trimmed(question.items).filter(Boolean);
  if (items.length < 2 || items.length > 4) return `Needs 2 to 4 items; this has ${items.length}.`;
  if (new Set(items.map(normalizeAnswer)).size !== items.length) return "Two items are the same.";
  return "";
}

function findRangeProblem(question: QuestionDraft): string {
  const { value, min, max } = question;
  if (value == null || min == null || max == null) return "Set the correct number and the accepted range.";
  if (min > max) return "The range starts above where it ends.";
  if (value < min || value > max) return "The correct number must sit inside the accepted range.";
  return "";
}

function findTypeAnswerProblem(question: QuestionDraft): string {
  return String(question.answer ?? "").trim() ? "" : "Add the answer.";
}

function findInfoProblem(question: QuestionDraft): string {
  return question.checkin?.on && question.checkin.options.filter(Boolean).length < 2 ? "A check-in needs at least 2 choices." : "";
}

const problemFinders: Partial<Record<QuestionDraft["type"], (question: QuestionDraft) => string>> = {
  button: findChoiceProblem,
  checkbox: findChoiceProblem,
  reorder: findReorderProblem,
  range: findRangeProblem,
  typeanswer: findTypeAnswerProblem,
  info: findInfoProblem,
};

/** Returns what the host must fix before the question can be used, or "" when it's complete. */
export function findQuestionProblem(question: QuestionDraft): string {
  if (!String(question.text ?? "").trim()) {
    return question.type === "info" ? "Add a title." : "Write the question.";
  }
  return problemFinders[question.type]?.(question) ?? "";
}
