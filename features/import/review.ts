import {
  candidatesFromQuizCom,
  candidatesFromTable,
  classifyCandidates,
  completeQuestion,
  defaultQuizTitle,
  type ImportItem,
  mostCommonDate,
} from "@/lib/import/items";
import { parseQuizComExport } from "@/lib/import/quiz-com";
import type { AiReviewResult } from "@/lib/import/aiReview";
import type { Sheet } from "@/lib/import/spreadsheet";
import { type ColumnMap, findHeaderRow, guessColumnMap } from "@/lib/import/table";
import { describeAnswer } from "@/lib/questions/storage";
import type { QuestionDraft } from "@/lib/questions/types";

export type Decision = "approve" | "reject";

export type Upload = { state: "idle" } | { state: "reading"; fileName: string } | { state: "error"; message: string };

export type Review = {
  fileName: string;
  sheets: Sheet[];
  sheetIndex: number;
  library: string[];
  /** Column choices for a plain table; Quiz.com exports don't need them. */
  map: ColumnMap;
  title: string;
  isTitleTouched: boolean;
  date: string;
  decisions: Record<number, Decision>;
  edits: Record<number, QuestionDraft>;
  /** Items AI changed, so the host knows to check them: it filled a missing answer, or updated an out-of-date one. */
  aiFilled: Record<number, AiChange>;
  /** The web page AI found today's answer on, per item, so the host can check it. */
  aiSources: Record<number, { title: string; url: string }>;
  /** AI's out-of-date check, by question text: a reason, or null when it looks timeless. */
  freshness: Record<string, string | null>;
  /** "Review with AI" findings per item; an empty list means AI found nothing ("AI checked"). */
  aiReview: Record<number, AiReviewResult>;
  current: number;
};

export type AiChange = "answer" | "update";

export type SetReview = (update: (review: Review) => Review) => void;

/** What a sheet holds: a Quiz.com export, or a table with a header row. */
export function readSheet(sheet: Sheet) {
  const quizCom = parseQuizComExport(sheet.rows);
  if (quizCom) return { kind: "quizcom" as const, quizCom };
  const headerIndex = findHeaderRow(sheet.rows);
  return { kind: "table" as const, headers: sheet.rows[headerIndex] ?? [], rows: sheet.rows.slice(headerIndex + 1) };
}

export function startReview(fileName: string, sheets: Sheet[], sheetIndex: number, library: string[]): Review {
  const sheet = readSheet(sheets[sheetIndex]);
  const map = sheet.kind === "table" ? guessColumnMap(sheet.headers) : guessColumnMap([]);
  const date = sheet.kind === "quizcom" ? sheet.quizCom.date : mostCommonDate(sheet.rows, map);
  return { fileName, sheets, sheetIndex, library, map, title: defaultQuizTitle(date), isTitleTouched: false, date, decisions: {}, edits: {}, aiFilled: {}, aiSources: {}, freshness: {}, aiReview: {}, current: 0 };
}

/** Items with the host's answer edits applied. A missing answer that's been added moves to review. */
export function effectiveItems(review: Review): ImportItem[] {
  const sheet = readSheet(review.sheets[review.sheetIndex]);
  const candidates = sheet.kind === "quizcom" ? candidatesFromQuizCom(sheet.quizCom) : candidatesFromTable(sheet.rows, review.map);
  return classifyCandidates(candidates, review.library).map((classified) => {
    const item = withFreshness(classified, review.freshness);
    const edit = review.edits[item.index];
    if (!edit) return item;
    const isNowComplete = !!completeQuestion(edit);
    if (item.status === "missing" && item.draft.text && isNowComplete) {
      return { ...item, draft: edit, status: "review", reason: "You added the answer." };
    }
    // The file's problem ("… Fix it before approving.") is fixed now, so its note goes; other notes stay.
    if (isNowComplete && item.reason.includes(FIX_BEFORE_APPROVING)) {
      const reason = item.reason.replace(/^.*?Fix it before approving\.\s*/, "");
      return { ...item, draft: edit, reason: reason || "You added the answer." };
    }
    return { ...item, draft: edit };
  });
}

/** How the file check ends a problem it found, e.g. "Pick the correct option. Fix it before approving." */
const FIX_BEFORE_APPROVING = "Fix it before approving.";

export const OUT_OF_DATE_PREFIX = "May be out of date:";

/** Whether AI's out-of-date check flagged this question. */
export function isOutOfDate(item: ImportItem): boolean {
  return item.reason.includes(OUT_OF_DATE_PREFIX);
}

/** A ready or to-review question AI flagged as out of date goes to review, with AI's reason. */
function withFreshness(item: ImportItem, freshness: Review["freshness"]): ImportItem {
  const reason = freshness[item.draft.text ?? ""];
  if (!reason || (item.status !== "ready" && item.status !== "review")) return item;
  const flag = `${OUT_OF_DATE_PREFIX} ${reason}`;
  return { ...item, status: "review", reason: item.reason ? `${item.reason} ${flag}` : `${flag} Check the answer is still true.` };
}

/** Questions worth an out-of-date check that haven't had one: ready or to review, with an answer. */
export function questionsToCheckFreshness(review: Review): { text: string; answer: string; year: string | null }[] {
  const year = /^\d{4}/.test(review.date) ? review.date.slice(0, 4) : null;
  const seen = new Set<string>();
  return effectiveItems(review).flatMap((item) => {
    const text = item.draft.text ?? "";
    if (!text || text in review.freshness || seen.has(text) || (item.status !== "ready" && item.status !== "review")) return [];
    const question = completeQuestion(item.draft);
    if (!question || question.type === "info") return [];
    seen.add(text);
    return [{ text, answer: describeAnswer(question).slice(0, 300), year }];
  });
}

const DEFAULT_DECISION: Record<ImportItem["status"], Decision | undefined> = {
  ready: "approve",
  review: undefined,
  duplicate: "reject",
  missing: "reject",
};

/** Ready items are approved and duplicate or missing ones rejected, unless the host decides otherwise. */
export function decisionFor(item: ImportItem, decisions: Review["decisions"]): Decision | undefined {
  return decisions[item.index] ?? DEFAULT_DECISION[item.status];
}

/** Whether a question is left out only because of its default (a duplicate or no answer), not because the host chose. */
export function isLeftOutByDefault(item: ImportItem, decisions: Review["decisions"]): boolean {
  return decisions[item.index] === undefined && DEFAULT_DECISION[item.status] === "reject";
}

/** "1 question", "2 questions". */
export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** The quiz date for display, e.g. "4 Mar 2025". */
export const formatPlayedDate = (dateIso: string) => {
  const noon = `${dateIso}T12:00:00`;
  return new Date(noon).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** The parts of a review the host can change: compared with the fresh review to tell whether there's work to lose. */
export function reviewChoices(review: Review) {
  const { sheetIndex, map, title, date, decisions, edits } = review;
  return { sheetIndex, map, title, date, decisions, edits };
}

/** How many questions the host has decided on or edited: work a column or sheet change would throw away. */
export function reviewWorkCount(review: Pick<Review, "decisions" | "edits">): number {
  return new Set([...Object.keys(review.decisions), ...Object.keys(review.edits)]).size;
}
