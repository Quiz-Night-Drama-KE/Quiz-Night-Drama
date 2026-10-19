import { buildQuestion } from "./buildQuestion";
import type { Question, QuestionType } from "./types";
import { findQuestionProblem } from "./validate";

/**
 * What the question editor holds while the host types. Every type's fields live
 * here at once, so switching type keeps what was already written.
 */
export type QuestionDraft = {
  type: QuestionType;
  text: string;
  /** Button: the correct answer. Type answer: the answer. */
  correct: string;
  /** Button: the 3 wrong answers. */
  wrong: [string, string, string];
  /** Checkbox: 4 options, each marked correct or wrong. */
  checkboxOptions: { text: string; isCorrect: boolean }[];
  /** Type answer: other accepted answers. */
  alts: string[];
  /** Range: typed as text so the host can type freely. */
  value: string;
  min: string;
  max: string;
  unit: string;
  /** Reorder: up to 4 items, in the correct order. */
  items: [string, string, string, string];
  /** Info slide text. */
  body: string;
  /** Info slide image's storage path, or "". */
  image: string;
  /** Info slide check-in poll, answered on phones and not scored. */
  checkinOn: boolean;
  checkinOptions: [string, string, string, string];
};

export const DEFAULT_CHECKIN_OPTIONS: QuestionDraft["checkinOptions"] = ["Loving it", "All good", "Too hard", "Too easy"];

export function emptyDraft(type: QuestionType = "button"): QuestionDraft {
  return {
    type,
    text: "",
    correct: "",
    wrong: ["", "", ""],
    checkboxOptions: [
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ],
    alts: [""],
    value: "",
    min: "",
    max: "",
    unit: "",
    items: ["", "", "", ""],
    body: "",
    image: "",
    checkinOn: false,
    checkinOptions: [...DEFAULT_CHECKIN_OPTIONS],
  };
}

/** Opens an existing question in the editor. */
export function draftFromQuestion(question: Question): QuestionDraft {
  const draft = { ...emptyDraft(question.type), text: question.text };
  switch (question.type) {
    case "button": {
      const wrong = question.options.filter((option) => option !== question.answer);
      return { ...draft, correct: question.answer, wrong: [wrong[0] ?? "", wrong[1] ?? "", wrong[2] ?? ""] };
    }
    case "checkbox":
      return {
        ...draft,
        checkboxOptions: question.options.map((option) => ({ text: option, isCorrect: question.answers.includes(option) })),
      };
    case "reorder":
      return { ...draft, items: [0, 1, 2, 3].map((index) => question.items[index] ?? "") as QuestionDraft["items"] };
    case "range":
      return { ...draft, value: String(question.value), min: String(question.min), max: String(question.max), unit: question.unit ?? "" };
    case "typeanswer":
      return { ...draft, correct: question.answer, alts: question.alts.length ? question.alts : [""] };
    case "info":
      return {
        ...draft,
        body: question.body,
        image: question.image ?? "",
        checkinOn: !!question.checkin?.on,
        checkinOptions: question.checkin?.on
          ? ([0, 1, 2, 3].map((index) => question.checkin?.options[index] ?? "") as QuestionDraft["checkinOptions"])
          : draft.checkinOptions,
      };
  }
}

const trim = (value: string) => value.trim();

/** Problems the editor catches before the shared validation: blank button fields. */
function findButtonDraftProblem(draft: QuestionDraft, text: string): string {
  if (draft.type !== "button") return "";
  if (!text) return "Write the question.";
  if (!trim(draft.correct)) return "Add the correct answer.";
  if (draft.wrong.some((wrong) => !trim(wrong))) return "Add all three wrong answers.";
  return "";
}

/** Range numbers that didn't parse, explained in the host's terms. */
function findRangeNumberProblem(draft: QuestionDraft, question: Question): string {
  if (question.type !== "range") return "";
  if (Number.isNaN(question.value)) return trim(draft.value) ? "Use numbers for the answer and the range." : "Add the correct number.";
  if (Number.isNaN(question.min) || Number.isNaN(question.max)) {
    return trim(draft.min) && trim(draft.max) ? "Use numbers for the answer and the range." : "Set the range: the lowest and highest answers you’ll accept.";
  }
  return "";
}

/**
 * Turns the draft into a question, or explains what's missing.
 * Button options keep the correct answer first; the server shuffles them when saving.
 */
export function questionFromDraft(draft: QuestionDraft): { question: Question } | { problem: string } {
  const text = trim(draft.text);
  const buttonProblem = findButtonDraftProblem(draft, text);
  if (buttonProblem) return { problem: buttonProblem };
  const question = buildQuestion(draft, text);
  const problem = findRangeNumberProblem(draft, question) || findQuestionProblem(question);
  return problem ? { problem } : { question };
}
