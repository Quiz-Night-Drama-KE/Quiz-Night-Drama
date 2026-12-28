import {
  candidatesFromQuizCom,
  candidatesFromTable,
  classifyCandidates,
  completeQuestion,
  defaultQuizTitle,
  type ImportItem,
  mostCommonDate,
} from "@/lib/import/items";
import { parseQuizComExport } from "@/lib/import/quizCom";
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
  map: ColumnMap;
  title: string;
  isTitleTouched: boolean;
  date: string;
  decisions: Record<number, Decision>;
  edits: Record<number, QuestionDraft>;
  aiFilled: Record<number, AiChange>;
  aiSources: Record<number, { title: string; url: string }>;
  freshness: Record<string, string | null>;
  aiReview: Record<number, AiReviewResult>;
  current: number;
};

export type AiChange = "answer" | "update";

export type SetReview = (update: (review: Review) => Review) => void;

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
    if (isNowComplete && item.reason.includes(FIX_BEFORE_APPROVING)) {
      const reason = item.reason.replace(/^.*?Fix it before approving\.\s*/, "");
      return { ...item, draft: edit, reason: reason || "You added the answer." };
    }
    return { ...item, draft: edit };
  });
}

const FIX_BEFORE_APPROVING = "Fix it before approving.";

export const OUT_OF_DATE_PREFIX = "May be out of date:";

export function isOutOfDate(item: ImportItem): boolean {
  return item.reason.includes(OUT_OF_DATE_PREFIX);
}

function withFreshness(item: ImportItem, freshness: Review["freshness"]): ImportItem {
  const reason = freshness[item.draft.text ?? ""];
  if (!reason || (item.status !== "ready" && item.status !== "review")) return item;
  const flag = `${OUT_OF_DATE_PREFIX} ${reason}`;
  return { ...item, status: "review", reason: item.reason ? `${item.reason} ${flag}` : `${flag} Check the answer is still true.` };
}

export function questionsToCheckFreshness(review: Review): { text: string; answer: string; year: string | null }[] {
  const year = /^\d{4}/.test(review.date) ? review.date.slice(0, 4) : null;
  const seen = new Set<string>();
  return effectiveItems(review).flatMap((item) => {
    const text = item.draft.text ?? "";
    if (!text || text in review.freshness || seen.has(text) || (item.status !== "ready" && item.status !== "review")) return [];
    const question = completeQuestion(item.draft);
    if (!question) return [];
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

export function decisionFor(item: ImportItem, decisions: Review["decisions"]): Decision | undefined {
  return decisions[item.index] ?? DEFAULT_DECISION[item.status];
}

export function isLeftOutByDefault(item: ImportItem, decisions: Review["decisions"]): boolean {
  return decisions[item.index] === undefined && DEFAULT_DECISION[item.status] === "reject";
}

export function reviewChoices(review: Review) {
  const { sheetIndex, map, title, date, decisions, edits } = review;
  return { sheetIndex, map, title, date, decisions, edits };
}

export function reviewWorkCount(review: Pick<Review, "decisions" | "edits">): number {
  return new Set([...Object.keys(review.decisions), ...Object.keys(review.edits)]).size;
}

export const hasNoAnswer = (draft: QuestionDraft): boolean => !draft.answer && !draft.answers?.length && draft.value == null && draft.min == null && !draft.items?.length;
