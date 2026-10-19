import type { QuestionDraft } from "./draft";
import { parseNumber } from "./normalize";
import type { Question } from "./types";

const trim = (value: string) => value.trim();

/** The draft's current type as a question, unchecked. Unparsed range numbers become NaN. */
export function buildQuestion(draft: QuestionDraft, text: string): Question {
  switch (draft.type) {
    case "button":
      return { type: "button", text, answer: trim(draft.correct), options: [draft.correct, ...draft.wrong].map(trim) };
    case "checkbox": {
      const options = draft.checkboxOptions.map((option) => trim(option.text));
      const answers = draft.checkboxOptions.filter((option) => option.isCorrect && trim(option.text)).map((option) => trim(option.text));
      return { type: "checkbox", text, options, answers };
    }
    case "reorder":
      return { type: "reorder", text, items: draft.items.map(trim).filter(Boolean) };
    case "range": {
      const value = parseNumber(draft.value) ?? Number.NaN;
      const min = parseNumber(draft.min) ?? Number.NaN;
      const max = parseNumber(draft.max) ?? Number.NaN;
      const unit = trim(draft.unit);
      return { type: "range", text, value, min, max, ...(unit ? { unit } : {}) };
    }
    case "typeanswer":
      return { type: "typeanswer", text, answer: trim(draft.correct), alts: draft.alts.map(trim).filter(Boolean) };
    case "info":
      return {
        type: "info",
        text,
        body: draft.body,
        ...(draft.image ? { image: draft.image } : {}),
        ...(draft.checkinOn ? { checkin: { on: true, options: draft.checkinOptions.map(trim).filter(Boolean) } } : {}),
      };
  }
}
