import type { AiFinding } from "@/lib/import/aiReview";
import type { ImportItem } from "@/lib/import/items";
import { findQuestionProblem } from "@/lib/questions/validate";
import { decisionFor, isOutOfDate, OUT_OF_DATE_PREFIX, type Review } from "./review";

/**
 * Something the host should look at before keeping a question. "Hard" issues (no text,
 * a missing answer, a likely duplicate) stay until the host fixes them; "soft" ones from the
 * file or the out-of-date check clear once "Review with AI" finds nothing wrong.
 */
export type Issue = {
  kind: "missing" | "duplicate" | "problem" | "dated" | "note" | "ai";
  label: string;
  /** More detail, e.g. the library question it matches. */
  detail?: string;
  /** For AI findings: where in the item's findings this one sits, to apply its fix. */
  finding?: AiFinding & { position: number };
};

const AI_LABEL: Record<AiFinding["kind"], string> = {
  answer: "Answer may be wrong",
  spelling: "Spelling or grammar",
  ambiguous: "Could be ambiguous",
  dated: "May be out of date",
};

const ADDED_ANSWER = "You added the answer.";

/** Everything open on a question, quietest first-class issue first. Empty means it can be approved in bulk. */
export function itemIssues(item: ImportItem, review: Pick<Review, "aiReview">): Issue[] {
  const { draft } = item;
  if (!draft.text) return [{ kind: "missing", label: "No question text", detail: item.reason }];
  const issues: Issue[] = [];
  if (item.status === "duplicate") {
    const match = /“(.+)”$/.exec(item.reason)?.[1];
    issues.push({ kind: "duplicate", label: "Already in your library", detail: match ?? item.reason });
  }
  const problem = draft.type === "info" ? null : findQuestionProblem(draft);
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

/** Questions the host hasn't decided on yet (duplicates and missing answers start out left out). */
export const undecidedItems = (attention: ImportItem[], review: Review) => attention.filter((item) => !decisionFor(item, review.decisions));

/** Whether an issue blocks keeping the question: no text, or an answer that's missing or doesn't fit. */
export const isBlockingIssue = (issue: Issue) => issue.kind === "missing" || issue.kind === "problem";

/**
 * Undecided questions that can be kept: what "Approve N and continue" approves. Notes and AI findings
 * show on the card for the host to read; only a missing or broken answer holds a question back.
 */
export const cleanUndecided = (attention: ImportItem[], review: Review) =>
  undecidedItems(attention, review).filter((item) => !itemIssues(item, review).some(isBlockingIssue));

/** The next undecided question with an open issue after `position`, wrapping around; -1 when there's none. */
export function nextNeedingLook(attention: ImportItem[], review: Review, position: number): number {
  const order = [...attention.keys()].map((offset) => (position + 1 + offset) % attention.length);
  return order.find((index) => !decisionFor(attention[index], review.decisions) && itemIssues(attention[index], review).length > 0) ?? -1;
}
