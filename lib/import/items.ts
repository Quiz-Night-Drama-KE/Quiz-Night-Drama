import { questionSchema } from "@/lib/questions/schema";
import type { Question, QuestionDraft } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { findDuplicate } from "./similarity";
import { type Candidate } from "./candidates";
import { formatDay } from "@/lib/nights/dates";

export { candidatesFromQuizCom, candidatesFromTable, mostCommonDate } from "./candidates";

export type ImportStatus = "ready" | "review" | "duplicate" | "missing";

export type ImportItem = {
  index: number;
  draft: QuestionDraft;
  stats?: { played: number; correct: number };
  status: ImportStatus;
  reason: string;
};

export function classifyCandidates(candidates: Candidate[], libraryTexts: string[]): ImportItem[] {
  const seen: string[] = [];
  return candidates.map(({ draft, stats, note = "", hasNoAnswer }, index) => {
    const text = draft.text ?? "";
    const base = { index, draft, ...(stats ? { stats } : {}) };
    if (!text) return { ...base, status: "missing", reason: "This row has no question text." };
    if (hasNoAnswer) return { ...base, status: "missing", reason: "The answer is missing. Add it to import this question." };

    const duplicate = findDuplicate(text, libraryTexts) ?? findDuplicate(text, seen);
    if (duplicate) {
      return { ...base, status: "duplicate", reason: `Looks like a question already in your library: “${duplicate}”` };
    }
    seen.push(text);

    const problem = findQuestionProblem(draft);
    if (note || problem) return { ...base, status: "review", reason: note || `${problem} Fix it before approving.` };
    return { ...base, status: "ready", reason: "" };
  });
}

export function completeQuestion(draft: QuestionDraft): Question | null {
  if (findQuestionProblem(draft)) return null;
  const parsed = questionSchema.safeParse({
    ...draft,
    ...(draft.type === "typeanswer" ? { alts: draft.alts ?? [] } : {}),
  });
  return parsed.success ? parsed.data : null;
}

export function defaultQuizTitle(dateIso: string): string {
  return dateIso ? `Quiz on ${formatDay(dateIso)}` : "Imported quiz";
}

export function optionToReplace(options: string[], newAnswer: string, oldAnswer = ""): string | undefined {
  if (options.includes(newAnswer)) return undefined;
  return options.findLast((option) => option !== oldAnswer) ?? options.at(-1);
}

export function withNewAnswer(draft: QuestionDraft, newAnswer: string): QuestionDraft {
  const answer = newAnswer.trim();
  if (draft.type !== "button") return { ...draft, answer };
  const options = draft.options ?? [];
  const replaced = optionToReplace(options, answer, draft.answer);
  return { ...draft, answer, options: replaced === undefined ? options : options.map((option) => (option === replaced ? answer : option)) };
}
