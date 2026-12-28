import type { AiFinding } from "@/lib/import/aiReview";
import type { ImportItem } from "@/lib/import/items";
import { findQuestionProblem } from "@/lib/questions/validate";
import { decisionFor, isOutOfDate, OUT_OF_DATE_PREFIX, type Review } from "./review";

export type Issue = {
  kind: "missing" | "duplicate" | "problem" | "dated" | "note" | "ai";
  label: string;
  detail?: string;
  finding?: AiFinding & { position: number };
};

const AI_LABEL: Record<AiFinding["kind"], string> = {
  answer: "Answer may be wrong",
  spelling: "Spelling or grammar",
  ambiguous: "Could be ambiguous",
  dated: "May be out of date",
};

const ADDED_ANSWER = "You added the answer.";

export function itemIssues(item: ImportItem, review: Pick<Review, "aiReview">): Issue[] {
  const { draft } = item;
  if (!draft.text) return [{ kind: "missing", label: "No question text", detail: item.reason }];
  const issues: Issue[] = [];
  if (item.status === "duplicate") {
    const match = /“(.+)”$/.exec(item.reason)?.[1];
    issues.push({ kind: "duplicate", label: "Already in your library", detail: match ?? item.reason });
  }
  const problem = findQuestionProblem(draft);
  if (problem) issues.push({ kind: problem && item.status === "missing" ? "missing" : "problem", label: item.status === "missing" ? "Answer missing" : "Needs fixing", detail: problem });
  const ai = review.aiReview[item.index];
  const isAiClean = !!ai && ai.findings.length === 0;
  if (!problem && item.status === "review" && item.reason && item.reason !== ADDED_ANSWER && !isAiClean) {
    if (isOutOfDate(item)) {
      const reason = item.reason.slice(item.reason.indexOf(OUT_OF_DATE_PREFIX) + OUT_OF_DATE_PREFIX.length).trim();
      issues.push({ kind: "dated", label: "May be out of date", detail: reason });
    } else {
      issues.push({ kind: "note", label: "Check this", detail: item.reason });
    }
  }
  ai?.findings.forEach((finding, position) => issues.push({ kind: "ai", label: AI_LABEL[finding.kind], detail: finding.note, finding: { ...finding, position } }));
  return issues;
}

export const undecidedItems = (attention: ImportItem[], review: Review) => attention.filter((item) => !decisionFor(item, review.decisions));

export const isBlockingIssue = (issue: Issue) => issue.kind === "missing" || issue.kind === "problem";

export const cleanUndecided = (attention: ImportItem[], review: Review) =>
  undecidedItems(attention, review).filter((item) => !itemIssues(item, review).some(isBlockingIssue));

export function nextNeedingLook(attention: ImportItem[], review: Review, position: number): number {
  const order = [...attention.keys()].map((offset) => (position + 1 + offset) % attention.length);
  return order.find((index) => !decisionFor(attention[index], review.decisions) && itemIssues(attention[index], review).length > 0) ?? -1;
}
