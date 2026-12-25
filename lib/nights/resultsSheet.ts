import type { Mark } from "@/lib/live/scoring";
import type { Question } from "@/lib/questions/types";

/** One cell of the report: text or a number; "" is a blank cell. */
export type SheetCell = string | number;

/** A question as it was asked that night, in the night's order. multiplier is 2 on the final bonus question. */
export type ResultsQuestion = { id: string; question: Question; multiplier: number; /** The round it was in (1-based), when known. */ round?: { number: number; topic: string } };

/** A team's flag on a question's marking; status is "awarded" when the host upheld it. */
export type ResultsDispute = { teamId: string; questionId: string; status: string };

/** A team's stored answer with its marks. mark.maxPoints already includes the multiplier. */
export type ResultsAnswer = { teamId: string; questionId: string; payload: unknown; mark: Mark; answerMs: number | null };

/** Everything one night's report needs. Imported nights have questions but no teams or answers. */
export type NightResults = {
  title: string;
  /** "2026-11-20" */
  nightDate: string;
  questions: ResultsQuestion[];
  teams: { id: string; name: string }[];
  answers: ResultsAnswer[];
  disputes?: ResultsDispute[];
};

/** Quotes a CSV cell when it has a comma, quote or line break; text that a spreadsheet would read as a formula gets a leading '. */
export function csvCell(value: SheetCell): string {
  const cell = String(value);
  const safe = typeof value === "string" && value !== "-" && /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The rows as CSV text, CRLF line endings. */
export function toCsv(rows: SheetCell[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

const cleanName = (value: string) => value.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();

/** "2026-11-20 Friday trivia results.csv" (or .xlsx). */
export function resultsFileName(night: { title: string; nightDate: string }, extension: "csv" | "xlsx"): string {
  return `${night.nightDate} ${cleanName(night.title) || "Quiz night"} results.${extension}`;
}

/** Excel sheet names: at most maxLength (31) characters, none of \ / ? * [ ] :, and unique in the workbook. */
export function sheetNames(nights: { title: string; nightDate: string }[], maxLength = 31): string[] {
  const used = new Set<string>();
  return nights.map((night) => {
    const base = `${night.nightDate} ${night.title}`.replace(/[\\/?*[\]:]/g, " ").replace(/\s+/g, " ").trim().replace(/^'+|'+$/g, "") || "Quiz night";
    let name = base.slice(0, maxLength).trim();
    for (let copy = 2; used.has(name.toLowerCase()); copy += 1) {
      const suffix = ` (${copy})`;
      name = `${base.slice(0, maxLength - suffix.length).trim()}${suffix}`;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

/**
 * The two sheets each night gets in a workbook: "<night> Results" (the same as the CSV) and "<night> Questions".
 * The night part is cut to 19 characters so every name fits Excel's 31, and stays unique.
 */
export function nightSheetNames(nights: { title: string; nightDate: string }[]): { results: string; questions: string }[] {
  return sheetNames(nights, 19).map((stem) => ({ results: `${stem} Results`, questions: `${stem} Questions` }));
}
