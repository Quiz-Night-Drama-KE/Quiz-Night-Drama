import { type QuestionDraft, emptyDraft } from "./draft";
import { parseNumber } from "./normalize";
import type { QuestionType } from "./types";

export const trim = (value: string) => value.trim();
const NUMERIC = /^[-+]?(\d[\d,]*(\.\d+)?|\.\d+)$/;

/** The number a typed answer stands for, as text, or "" when the answer isn't a plain number. */
function numericText(answer: string): string {
  const text = trim(answer);
  return NUMERIC.test(text) && parseNumber(text) !== null ? text : "";
}

/** The answer of the draft's current type as text: what carries into a single-answer type. */
export function primaryAnswer(draft: QuestionDraft): string {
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
export function optionTexts(draft: QuestionDraft): string[] {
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

export const four = <T>(list: T[], blank: T): [T, T, T, T] => [0, 1, 2, 3].map((index) => list[index] ?? blank) as [T, T, T, T];

/** Seeds the target's fields from the source draft. Fields the target doesn't use stay blank. */
export function carryOver(from: QuestionDraft, to: QuestionType): QuestionDraft {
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

export const filled = (list: string[]) => list.filter((entry) => trim(entry)).length;

/** A true or false draft as the plain button draft it stands for, so it converts like one. */
export function withoutTrueFalse(draft: QuestionDraft): QuestionDraft {
  if (!draft.trueFalse) return draft;
  const answer = draft.trueFalseAnswer;
  if (!answer) return { ...draft, trueFalse: false };
  return { ...draft, trueFalse: false, correct: answer, wrong: [answer === "True" ? "False" : "True", "", ""] };
}
