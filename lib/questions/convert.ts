import { type QuestionDraft, draftForKind, emptyDraft } from "./draft";
import { kindOfDraft } from "./kinds";
import { parseNumber } from "./normalize";
import type { QuestionType } from "./types";
import { valuesDiffer } from "@/lib/forms/dirtiness";

/** A part of the editor that needs the host's eye after the type changed. */
export type AttentionField = "correct" | "wrong" | "options" | "value" | "range" | "items";

export type Attention = { field: AttentionField; message: string };

export type Conversion = { draft: QuestionDraft; attention: Attention[] };

const trim = (value: string) => value.trim();
const NUMERIC = /^[-+]?(\d[\d,]*(\.\d+)?|\.\d+)$/;

/** The number a typed answer stands for, as text, or "" when the answer isn't a plain number. */
function numericText(answer: string): string {
  const text = trim(answer);
  return NUMERIC.test(text) && parseNumber(text) !== null ? text : "";
}

/** The answer of the draft's current type as text: what carries into a single-answer type. */
function primaryAnswer(draft: QuestionDraft): string {
  switch (draft.type) {
    case "button":
    case "typeanswer":
      return trim(draft.correct);
    case "checkbox":
      return trim(draft.checkboxOptions.find((option) => option.isCorrect && trim(option.text))?.text ?? "");
    case "range":
      return trim(draft.value);
    case "music":
      return trim(draft.musicAsk === "artist" ? draft.artist : draft.song);
    default:
      return "";
  }
}

/** Every option the draft offers, the correct ones first, for types that list options. */
function optionTexts(draft: QuestionDraft): string[] {
  switch (draft.type) {
    case "button":
      return [draft.correct, ...draft.wrong].map(trim);
    case "checkbox":
      return draft.checkboxOptions.map((option) => trim(option.text));
    case "reorder":
      return draft.items.map(trim);
    default:
      return [];
  }
}

/** Whether anything beyond the question's text was filled in for the draft's current type. */
function hasAnswerContent(draft: QuestionDraft): boolean {
  return valuesDiffer({ ...draft, text: "" }, { ...draftForKind(kindOfDraft(draft)), text: "" });
}

const four = <T>(list: T[], blank: T): [T, T, T, T] => [0, 1, 2, 3].map((index) => list[index] ?? blank) as [T, T, T, T];

/** Seeds the target's fields from the source draft. Fields the target doesn't use stay blank. */
function carryOver(from: QuestionDraft, to: QuestionType): QuestionDraft {
  const next = { ...emptyDraft(to), text: from.text };
  const answer = primaryAnswer(from);
  const options = optionTexts(from);
  switch (to) {
    case "button": {
      if (from.type === "checkbox") {
        const correct = from.checkboxOptions.filter((option) => option.isCorrect && trim(option.text));
        const rest = from.checkboxOptions.filter((option) => option !== correct[0]).map((option) => trim(option.text));
        return { ...next, correct: answer, wrong: [rest[0] ?? "", rest[1] ?? "", rest[2] ?? ""] };
      }
      if (from.type === "reorder") return { ...next, correct: options[0], wrong: [options[1], options[2], options[3]] };
      return { ...next, correct: answer };
    }
    case "checkbox": {
      if (from.type === "button") return { ...next, checkboxOptions: options.map((text, index) => ({ text, isCorrect: index === 0 })) };
      if (from.type === "reorder") return { ...next, checkboxOptions: options.map((text) => ({ text, isCorrect: false })) };
      return { ...next, checkboxOptions: next.checkboxOptions.map((option, index) => (index === 0 ? { text: answer, isCorrect: true } : option)) };
    }
    case "typeanswer": {
      const alts = from.type === "checkbox" ? from.checkboxOptions.filter((option) => option.isCorrect && trim(option.text)).slice(1).map((option) => trim(option.text)) : [];
      return { ...next, correct: answer, alts: alts.length ? alts : [""] };
    }
    case "range":
      return { ...next, value: numericText(answer), unit: from.type === "range" ? from.unit : "" };
    case "reorder":
      return { ...next, items: four(from.type === "button" || from.type === "checkbox" ? options : [], "") };
    case "music":
      // A typed or chosen answer most likely names the song.
      return { ...next, song: answer, songAlts: from.type === "typeanswer" && filled(from.alts) ? from.alts : [""] };
    default:
      return next;
  }
}

const filled = (list: string[]) => list.filter((entry) => trim(entry)).length;

/** What the converted draft still lacks, in the host's words. */
function missingParts(draft: QuestionDraft): Attention[] {
  switch (draft.type) {
    case "button":
      return [
        ...(trim(draft.correct) ? [] : [{ field: "correct" as const, message: "Add the correct answer." }]),
        ...(filled(draft.wrong) === 3 ? [] : [{ field: "wrong" as const, message: "Add three wrong answers." }]),
      ];
    case "checkbox":
      return [
        ...(filled(draft.checkboxOptions.map((option) => option.text)) < 4 ? [{ field: "options" as const, message: "Fill in all four options." }] : []),
        ...(draft.checkboxOptions.some((option) => option.isCorrect && trim(option.text)) ? [] : [{ field: "options" as const, message: "Mark at least one option as correct." }]),
      ];
    case "typeanswer":
      return trim(draft.correct) ? [] : [{ field: "correct", message: "Add the answer." }];
    case "range":
      return [
        ...(trim(draft.value) ? [] : [{ field: "value" as const, message: "Add the correct number. The old answer wasn’t a plain number." }]),
      ];
    case "reorder":
      return filled(draft.items) >= 2 ? [] : [{ field: "items", message: "Add 2 to 4 items in the correct order." }];
    case "music":
      return trim(draft.song) ? [] : [{ field: "correct", message: "Add the song title, then paste the YouTube link." }];
    case "info":
      return [];
  }
}

/** Parts that were carried over but need a second look because their meaning changed. */
function doubtfulParts(from: QuestionDraft, to: QuestionType): Attention[] {
  if (to === "reorder" && (from.type === "button" || from.type === "checkbox") && filled(optionTexts(from)) > 0) {
    return [{ field: "items", message: "These came from the options. Put them in the correct order." }];
  }
  if (to === "button" && from.type === "checkbox") {
    const correctCount = from.checkboxOptions.filter((option) => option.isCorrect && trim(option.text)).length;
    if (correctCount > 1) return [{ field: "correct", message: "Several options were correct. Pick the one correct option; the rest are now wrong answers." }];
  }
  if (to === "button" && from.type === "reorder" && filled(from.items)) {
    return [{ field: "correct", message: "The items had an order, not a right answer. Pick the one correct option." }];
  }
  if (to === "checkbox" && from.type === "reorder" && filled(from.items)) {
    return [{ field: "options", message: "These came from the items. Mark the correct options." }];
  }
  return [];
}

/** A true or false draft as the plain button draft it stands for, so it converts like one. */
function withoutTrueFalse(draft: QuestionDraft): QuestionDraft {
  if (!draft.trueFalse) return draft;
  const answer = draft.trueFalseAnswer;
  if (!answer) return { ...draft, trueFalse: false };
  return { ...draft, trueFalse: false, correct: answer, wrong: [answer === "True" ? "False" : "True", "", ""] };
}

/**
 * Moves a draft to another question type, carrying over what still makes sense. The question
 * text always stays. Answers move across where they mean the same thing (a button's correct
 * option is a typed answer; a numeric answer is a range's value). Parts that can't be worked out
 * are left empty and listed in `attention`, so the host knows what to fill in.
 */
export function convertDraft(source: QuestionDraft, to: QuestionType): Conversion {
  if (source.type === to) return { draft: source, attention: [] };
  const draft = withoutTrueFalse(source);
  const next = carryOver(draft, to);
  if (!hasAnswerContent(draft)) return { draft: next, attention: [] };
  const attention = [...doubtfulParts(draft, to), ...missingParts(next)];
  // One entry per part: the first message says the most.
  const seen = new Set<AttentionField>();
  return { draft: next, attention: attention.filter(({ field }) => !seen.has(field) && !!seen.add(field)) };
}
