import { type QuestionDraft, draftForKind } from "./draft";
import { doubtfulParts, missingParts } from "./convertAttention";
import { carryOver, withoutTrueFalse } from "./convertCarryOver";
import { kindOfDraft } from "./kinds";
import type { QuestionType } from "./types";
import { valuesDiffer } from "@/lib/forms/dirtiness";

export type AttentionField = "correct" | "wrong" | "options" | "value" | "range" | "items";

export type Attention = { field: AttentionField; message: string };

export type Conversion = { draft: QuestionDraft; attention: Attention[] };

function hasAnswerContent(draft: QuestionDraft): boolean {
  return valuesDiffer({ ...draft, text: "" }, { ...draftForKind(kindOfDraft(draft)), text: "" });
}

export function convertDraft(source: QuestionDraft, to: QuestionType): Conversion {
  if (source.type === to) return { draft: source, attention: [] };
  const draft = withoutTrueFalse(source);
  const next = carryOver(draft, to);
  if (!hasAnswerContent(draft)) return { draft: next, attention: [] };
  const attention = [...doubtfulParts(draft, to), ...missingParts(next)];
  const seen = new Set<AttentionField>();
  return { draft: next, attention: attention.filter(({ field }) => !seen.has(field) && !!seen.add(field)) };
}
