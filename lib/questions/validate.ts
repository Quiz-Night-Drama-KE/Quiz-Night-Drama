import { normalizeAnswer } from "./normalize";
import type { QuestionDraft } from "./types";

const trimmed = (values: string[] | undefined): string[] => (values ?? []).map((value) => String(value).trim());

/** Returns what the host must fix before the question can be used, or "" when it's complete. */
export function findQuestionProblem(question: QuestionDraft): string {
  const { type } = question;

  if (!String(question.text ?? "").trim()) {
    return type === "info" ? "Add a title." : "Write the question.";
  }

  if (type === "button" || type === "checkbox") {
    const options = trimmed(question.options);
    if (options.length !== 4 || options.some((option) => !option)) {
      return `Needs exactly 4 options; this has ${options.filter(Boolean).length}.`;
    }
    if (new Set(options.map(normalizeAnswer)).size !== 4) {
      return "Two of the options are the same.";
    }
    if (type === "button") {
      if (!question.answer) return "Pick the correct option.";
      if (!options.includes(question.answer)) return "The answer isn’t one of the 4 options.";
    } else {
      const answers = question.answers ?? [];
      if (!answers.length) return "Tick at least one correct option.";
      if (answers.some((answer) => !options.includes(answer))) return "A correct answer isn’t one of the options.";
    }
  }

  if (type === "reorder") {
    const items = trimmed(question.items).filter(Boolean);
    if (items.length < 2 || items.length > 4) return `Needs 2 to 4 items; this has ${items.length}.`;
    if (new Set(items.map(normalizeAnswer)).size !== items.length) return "Two items are the same.";
  }

  if (type === "range") {
    const { value, min, max } = question;
    if (value == null || min == null || max == null) return "Set the correct number and the accepted range.";
    if (min > max) return "The range starts above where it ends.";
    if (min === max) return "Give a range from one number to a higher one, so near misses count.";
    if (value < min || value > max) return "The correct number must sit inside the accepted range.";
  }

  if (type === "typeanswer" && !String(question.answer ?? "").trim()) {
    return "Add the answer.";
  }

  if (type === "info" && question.checkin?.on && question.checkin.options.filter(Boolean).length < 2) {
    return "A check-in needs at least 2 choices.";
  }

  return "";
}
