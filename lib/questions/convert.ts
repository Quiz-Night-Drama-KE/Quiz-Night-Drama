import { type QuestionDraft, draftForKind } from "./draft";
import { doubtfulParts, missingParts } from "./convertAttention";
import { carryOver, withoutTrueFalse } from "./convertCarryOver";
import { kindOfDraft } from "./kinds";
import type { QuestionType } from "./types";
import { valuesDiffer } from "@/lib/forms/dirtiness";

/** A part of the editor that needs the host's eye after the type changed. */
export type AttentionField = "correct" | "wrong" | "options" | "value" | "range" | "items";

export type Attention = { field: AttentionField; message: string };

export type Conversion = { draft: QuestionDraft; attention: Attention[] };

/** Whether anything beyond the question's text was filled in for the draft's current type. */
function hasAnswerContent(draft: QuestionDraft): boolean {
  return valuesDiffer({ ...draft, text: "" }, { ...draftForKind(kindOfDraft(draft)), text: "" });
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
