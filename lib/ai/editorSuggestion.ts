import type { QuestionDraft } from "@/lib/questions/draft";
import { normalizeAnswer } from "@/lib/questions/normalize";
import type { FieldTask } from "./prompts";
import type { QuestionSpec } from "./questionSpec";

const isBlank = (value: string) => !value.trim();

/** The editor draft as the model sees it: only the current type's parts. */
export function describeEditorDraft(draft: QuestionDraft): Record<string, unknown> {
  const base = { question: draft.text };
  switch (draft.type) {
    case "button":
      return { ...base, correct_answer: draft.correct, wrong_answers: draft.wrong };
    case "checkbox":
      return { ...base, options: draft.checkboxOptions.map((option) => ({ text: option.text, correct: option.isCorrect })) };
    case "reorder":
      return { ...base, items_in_order: draft.items };
    case "range":
      return { ...base, value: draft.value, min: draft.min, max: draft.max, unit: draft.unit };
    case "typeanswer":
      return { ...base, answer: draft.correct, alternatives: draft.alts.filter(Boolean) };
    case "music":
      return base;
    case "info":
      return { ...base, body: draft.body };
  }
}

type Merge = { next: QuestionDraft; spec: QuestionSpec; task: FieldTask; fillsBlanks: boolean };

function mergeButton({ next, spec, task, fillsBlanks }: Merge): void {
  const answer = spec.answer.trim();
  if (answer && (task === "correct" || (fillsBlanks && isBlank(next.correct)))) next.correct = answer;
  const wrong = spec.options.map((option) => option.trim()).filter((option) => option && normalizeAnswer(option) !== normalizeAnswer(next.correct));
  if (task === "wrong") {
    next.wrong = [0, 1, 2].map((index) => wrong[index] ?? next.wrong[index]) as QuestionDraft["wrong"];
  } else if (fillsBlanks) {
    const pool = [...wrong];
    next.wrong = next.wrong.map((current) => (isBlank(current) ? (pool.shift() ?? current) : current)) as QuestionDraft["wrong"];
  }
}

function mergeCheckbox({ next, spec, task, fillsBlanks }: Merge): void {
  if (task !== "options" && !fillsBlanks) return;
  const correct = new Set(spec.answers.map(normalizeAnswer));
  const options = spec.options.map((option) => option.trim());
  next.checkboxOptions = next.checkboxOptions.map((current, index) =>
    isBlank(current.text) && options[index] ? { text: options[index], isCorrect: correct.has(normalizeAnswer(options[index])) } : current,
  );
  if (!next.checkboxOptions.some((option) => option.isCorrect)) next.checkboxOptions[0].isCorrect = true;
}

function mergeReorder({ next, spec, task, fillsBlanks }: Merge): void {
  const items = spec.items.map((item) => item.trim()).filter(Boolean).slice(0, 4);
  if (items.length && (task === "items" || (fillsBlanks && next.items.every(isBlank)))) {
    next.items = [0, 1, 2, 3].map((index) => items[index] ?? "") as QuestionDraft["items"];
  }
}

function mergeRange({ next, spec, task, fillsBlanks }: Merge): void {
  if (spec.value === null || (task !== "correct" && !(fillsBlanks && isBlank(next.value)))) return;
  next.value = String(spec.value);
  if (isBlank(next.min) && spec.min !== null) next.min = String(spec.min);
  if (isBlank(next.max) && spec.max !== null) next.max = String(spec.max);
  if (isBlank(next.unit) && spec.unit.trim()) next.unit = spec.unit.trim();
}

function mergeTypeAnswer({ next, spec, task, fillsBlanks }: Merge): void {
  const answer = spec.answer.trim();
  if (answer && (task === "correct" || (fillsBlanks && isBlank(next.correct)))) next.correct = answer;
  const alts = spec.alternatives.map((alt) => alt.trim()).filter((alt) => alt && normalizeAnswer(alt) !== normalizeAnswer(next.correct));
  if (alts.length && (task === "alternatives" || (task === "all" && next.alts.every(isBlank)))) next.alts = alts;
}

const mergers: Record<QuestionDraft["type"], (merge: Merge) => void> = {
  button: mergeButton,
  checkbox: mergeCheckbox,
  reorder: mergeReorder,
  range: mergeRange,
  typeanswer: mergeTypeAnswer,
  // Music and info slides get no AI help: the host writes them.
  music: () => {},
  info: () => {},
};

/**
 * Merges AI's suggestion into the editor draft for one task. A task fills its own
 * part; "question" and "all" also fill parts the host left empty. Nothing the host
 * wrote is replaced, except the part the task is about.
 */
export function mergeSuggestion(draft: QuestionDraft, spec: QuestionSpec, task: FieldTask): QuestionDraft {
  const next: QuestionDraft = structuredClone(draft);
  const text = spec.question.trim();
  if (text && (task === "question" || (task === "all" && isBlank(next.text)))) next.text = text;
  mergers[draft.type]({ next, spec, task, fillsBlanks: task === "all" || task === "question" });
  return next;
}
