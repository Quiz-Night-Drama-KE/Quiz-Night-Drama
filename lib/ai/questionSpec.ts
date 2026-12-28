import { z } from "zod";
import { completeQuestion } from "@/lib/import/items";
import { normalizeAnswer } from "@/lib/questions/normalize";
import type { Question, QuestionDraft } from "@/lib/questions/types";

export const AI_QUESTION_TYPES = ["button", "checkbox", "reorder", "range", "typeanswer"] as const;
export type AiQuestionType = (typeof AI_QUESTION_TYPES)[number];

export const questionSpecSchema = z.object({
  type: z.enum(AI_QUESTION_TYPES),
  question: z.string(),
  options: z.array(z.string()),
  answer: z.string(),
  answers: z.array(z.string()),
  items: z.array(z.string()),
  value: z.number().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  unit: z.string(),
  alternatives: z.array(z.string()),
});

export type QuestionSpec = z.infer<typeof questionSpecSchema>;

export function draftFromSpec(spec: QuestionSpec): QuestionDraft {
  const text = spec.question.trim();
  const options = spec.options.map((option) => option.trim()).filter(Boolean).slice(0, 4);
  const matchOption = (value: string) => options.find((option) => normalizeAnswer(option) === normalizeAnswer(value)) ?? value.trim();
  switch (spec.type) {
    case "button":
      return { type: "button", text, options, answer: matchOption(spec.answer) };
    case "checkbox":
      return { type: "checkbox", text, options, answers: [...new Set(spec.answers.map(matchOption))] };
    case "reorder":
      return { type: "reorder", text, items: spec.items.map((item) => item.trim()).filter(Boolean).slice(0, 4) };
    case "range": {
      const value = spec.value;
      const min = spec.min ?? value;
      const max = spec.max ?? value;
      if (value !== null && (min === null || max === null || min >= max)) return { type: "typeanswer", text, answer: String(value), alts: [] };
      return { type: "range", text, value, min, max, ...(spec.unit.trim() ? { unit: spec.unit.trim() } : {}) };
    }
    case "typeanswer":
      return {
        type: "typeanswer",
        text,
        answer: spec.answer.trim(),
        alts: spec.alternatives.map((alt) => alt.trim()).filter((alt) => alt && normalizeAnswer(alt) !== normalizeAnswer(spec.answer)),
      };
  }
}

export function questionFromSpec(spec: QuestionSpec): Question | null {
  return completeQuestion(draftFromSpec(spec));
}
