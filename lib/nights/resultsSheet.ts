import type { Mark } from "@/lib/live/scoring";
import type { Question } from "@/lib/questions/types";

export type SheetCell = string | number;

export type ResultsQuestion = { id: string; question: Question; multiplier: number; round?: { number: number; topic: string } };

export type ResultsDispute = { teamId: string; questionId: string; status: string };

export type ResultsAnswer = { teamId: string; questionId: string; payload: unknown; mark: Mark; answerMs: number | null };

export type NightResults = {
  title: string;
  nightDate: string;
  questions: ResultsQuestion[];
  teams: { id: string; name: string }[];
  answers: ResultsAnswer[];
  disputes?: ResultsDispute[];
};

export function csvCell(value: SheetCell): string {
  const cell = String(value);
  const safe = typeof value === "string" && value !== "-" && /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: SheetCell[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

const cleanName = (value: string) => value.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();

export function resultsFileName(night: { title: string; nightDate: string }, extension: "csv" | "xlsx"): string {
  return `${night.nightDate} ${cleanName(night.title) || "Quiz night"} results.${extension}`;
}

// fact: Excel sheet names must be unique, at most 31 characters, with none of \ / ? * [ ] :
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

export function nightSheetNames(nights: { title: string; nightDate: string }[]): { results: string; questions: string }[] {
  return sheetNames(nights, 19).map((stem) => ({ results: `${stem} Results`, questions: `${stem} Questions` }));
}
