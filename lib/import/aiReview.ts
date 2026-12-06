import { z } from "zod";
import { normalizeAnswer, parseNumber } from "@/lib/questions/normalize";
import type { QuestionDraft } from "@/lib/questions/types";
import { withNewAnswer } from "./items";

/** Questions per AI request when reviewing an import: small enough to stay quick, big enough to keep calls few. */
export const AI_REVIEW_BATCH = 15;

/** What AI can find wrong with an imported question. */
export type AiFindingKind = "answer" | "spelling" | "ambiguous" | "dated";

/** One thing AI found, with an optional one-click fix: corrected wording and/or a corrected answer. */
export type AiFinding = { kind: AiFindingKind; note: string; fix?: { text?: string; answer?: string } };

/** AI's review of one question: no findings means it looks fine ("AI checked"). */
export type AiReviewResult = { findings: AiFinding[] };

/** One imported question as it's sent for review. */
export const aiReviewQuestionSchema = z.object({
  type: z.enum(["button", "checkbox", "range", "typeanswer", "reorder"]),
  text: z.string().trim().min(1).max(500),
  answer: z.string().max(300),
  options: z.array(z.string().max(200)).max(8),
});

export type AiReviewQuestion = z.infer<typeof aiReviewQuestionSchema>;

export const aiReviewInputSchema = z.object({
  questions: z.array(aiReviewQuestionSchema).min(1).max(20),
  playedOn: z.string().max(10),
});

/** Structured output: every field required, "" for none, so it works with strict JSON schemas. */
export const aiReviewOutputSchema = z.object({
  results: z.array(
    z.object({
      n: z.number().int(),
      findings: z.array(
        z.object({
          kind: z.enum(["answer", "spelling", "ambiguous", "dated"]),
          note: z.string(),
          fixed_question: z.string(),
          fixed_answer: z.string(),
        }),
      ),
    }),
  ),
});

type AiReviewOutput = z.infer<typeof aiReviewOutputSchema>;

export function aiReviewPrompt(questions: AiReviewQuestion[], playedOn: string, today: Date): string {
  const numbered = questions.map((question, index) => ({ n: index + 1, ...question, ...(question.options.length ? {} : { options: undefined }) }));
  return `Today is ${today.toISOString().slice(0, 10)}. A host is importing pub quiz questions they asked${playedOn ? ` on ${playedOn}` : " earlier"}. Review each one before it goes into their library. Only report real problems:
- "answer": the given answer is likely wrong, or missing.
- "spelling": a spelling or grammar mistake in the question.
- "ambiguous": more than one defensible answer, or unclear when read aloud once.
- "dated": the answer may have changed since it was asked (title holders, records, "current" anything).
For each finding write "note": one short sentence for the host. Give a fix only when you're confident:
"fixed_question": the corrected question wording ("" to keep it); "fixed_answer": the correct answer ("" to keep it). For button questions, fixed_answer is one of the options, or, when the answer has changed and no option is right any more, today's correct answer (it will be added as an option).
Always give fixed_answer for a missing or wrong answer, and for a dated one give today's answer.
A question with no problems gets an empty findings list. Prefer no finding to a guess.
Return one result per question, with "n" matching its number.

Questions:
${JSON.stringify(numbered)}`;
}

const clean = (value: string, max: number) => value.replaceAll(/\s+/g, " ").trim().slice(0, max);

/** AI's findings per question, in order; null where AI skipped a question, so it can be checked again. */
export function readAiReview(questions: AiReviewQuestion[], output: AiReviewOutput): (AiReviewResult | null)[] {
  return questions.map((question, index) => {
    const result = output.results.find((entry) => entry.n === index + 1);
    if (!result) return null;
    const findings = result.findings.flatMap((finding): AiFinding[] => {
      const note = clean(finding.note, 240);
      if (!note) return [];
      const text = clean(finding.fixed_question, 500);
      const answer = clean(finding.fixed_answer, 200);
      const fix = { ...(text && text !== question.text ? { text } : {}), ...(answer && answer !== question.answer ? { answer } : {}) };
      return [{ kind: finding.kind, note, ...(Object.keys(fix).length ? { fix } : {}) }];
    });
    return { findings };
  });
}

/** The question as it's sent to AI, or null for ones AI can't review (no text, info slides). */
export function toAiReviewQuestion(draft: QuestionDraft): AiReviewQuestion | null {
  const text = draft.text?.trim();
  if (!text || draft.type === "info" || draft.type === "music") return null;
  const answer =
    draft.type === "checkbox"
      ? (draft.answers ?? []).join(" + ")
      : draft.type === "range"
        ? draft.value == null
          ? ""
          : String(draft.value)
        : draft.type === "reorder"
          ? (draft.items ?? []).join(" > ")
          : (draft.answer ?? "");
  const options = draft.type === "button" || draft.type === "checkbox" ? (draft.options ?? []) : [];
  return { type: draft.type, text: text.slice(0, 500), answer: answer.slice(0, 300), options: options.slice(0, 8).map((option) => option.slice(0, 200)) };
}

/** The draft with AI's fix applied, or null when the fix doesn't fit the question (e.g. an answer that isn't one of the options). */
export function withAiFix(draft: QuestionDraft, fix: NonNullable<AiFinding["fix"]>): QuestionDraft | null {
  let next: QuestionDraft = fix.text ? { ...draft, text: fix.text } : draft;
  if (fix.answer) {
    const answered = withAnswer(next, fix.answer);
    if (!answered) return null;
    next = answered;
  }
  return next === draft ? null : next;
}

function withAnswer(draft: QuestionDraft, answer: string): QuestionDraft | null {
  switch (draft.type) {
    case "button": {
      const option = (draft.options ?? []).find((candidate) => normalizeAnswer(candidate) === normalizeAnswer(answer));
      // No option is right any more: the correct answer goes in as a choice, the old answer stays as a distractor.
      return option ? { ...draft, answer: option } : withNewAnswer(draft, answer);
    }
    case "typeanswer":
      return { ...draft, answer };
    case "range": {
      const value = parseNumber(answer);
      if (value === null) return null;
      const halfWidth = draft.min != null && draft.max != null ? (draft.max - draft.min) / 2 : 0;
      return { ...draft, value, min: value - halfWidth, max: value + halfWidth };
    }
    default:
      return null;
  }
}

/** Whether a fix can be applied in one click. */
export const canApplyFix = (draft: QuestionDraft, finding: AiFinding): boolean => !!finding.fix && withAiFix(draft, finding.fix) !== null;

/**
 * Applies every fix AI could make to a question, in order, and says what changed: "update" when an
 * out-of-date answer was replaced, "answer" when the answer was filled or corrected, null when it only
 * changed wording or nothing.
 */
export function withAllAiFixes(draft: QuestionDraft, findings: AiFinding[]): { draft: QuestionDraft; change: "answer" | "update" | null } {
  let next = draft;
  let change: "answer" | "update" | null = null;
  for (const finding of findings) {
    const fixed = finding.fix && withAiFix(next, finding.fix);
    if (!fixed) continue;
    next = fixed;
    if (finding.fix?.answer) change = finding.kind === "dated" || change === "update" ? "update" : "answer";
  }
  return { draft: next, change };
}
