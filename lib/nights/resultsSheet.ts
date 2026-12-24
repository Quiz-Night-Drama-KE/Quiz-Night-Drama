import { isMarkedCorrect, type Mark, pointsFor, standings } from "@/lib/live/scoring";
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

/** The 11 leading columns, A to K, as in the Quiz.com results report. */
export const LEADING_HEADERS = [
  "Nickname",
  "Consent for communications",
  "City",
  "Email*",
  "Link to social network profile",
  "Place",
  "Total Score",
  "Time spent (seconds)",
  "Answers count",
  "Correct answers count",
  "Date UTC±0:00",
] as const;

const OPTION_COLUMNS = 4;
const LEAD = LEADING_HEADERS.length;

/** "April 18, 2020", the report's date format. */
export function reportDate(nightDate: string): string {
  return new Date(`${nightDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** The submitted value inside a stored payload ({ value }), or undefined. */
function submittedValue(payload: unknown): unknown {
  return payload && typeof payload === "object" && "value" in payload ? (payload as { value: unknown }).value : undefined;
}

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");
const pad = <T,>(cells: T[], fill: T): T[] => [...cells, ...Array<T>(Math.max(0, OPTION_COLUMNS - cells.length)).fill(fill)].slice(0, OPTION_COLUMNS);

/**
 * How a question fills its 4 answer columns. Quiz.com only has 4-option choice questions, so the other
 * types are mapped like this:
 * - button (true/false included): one column per option in order (true/false uses 2 of the 4); the
 *   chosen option's column gets 1 when right, 0 when wrong.
 * - checkbox: one column per option; every ticked option gets 1 if it is a correct option, 0 if not.
 * - reorder: the columns are the positions, headed by the correct order; 1 where the team put that
 *   item in the right place, 0 where it didn't.
 * - typeanswer and range: "Answer 1" is headed by the correct answer and holds the team's typed text
 *   (or number) instead of 1/0; the other 3 columns stay blank.
 * - music: "Answer 1" is the song and "Answer 2" the artist (whichever was asked), each holding what the
 *   team typed.
 * - info slides and polls aren't scored, so they're left out.
 * Score is the points earned (bonus multiplier included), or "-" when the team didn't answer. The
 * "Answered count" row counts the teams with an entry in each column (for choice questions: who picked it).
 */
function questionColumns(question: Question): { headers: string[]; cells: (value: unknown) => SheetCell[] } | null {
  switch (question.type) {
    case "info":
      return null;
    case "button":
      return {
        headers: pad(question.options, ""),
        cells: (value) => pad(question.options.map((option) => (option === value ? (option === question.answer ? 1 : 0) : "")), ""),
      };
    case "checkbox":
      return {
        headers: pad(question.options, ""),
        cells: (value) => {
          const ticked = Array.isArray(value) ? value : [];
          return pad(question.options.map((option) => (ticked.includes(option) ? (question.answers.includes(option) ? 1 : 0) : "")), "");
        },
      };
    case "reorder":
      return {
        headers: pad(question.items, ""),
        cells: (value) => {
          const order = Array.isArray(value) ? value : [];
          return pad(question.items.map((item, index) => (order.length ? (order[index] === item ? 1 : 0) : "")), "");
        },
      };
    case "range":
    case "typeanswer": {
      const answer =
        question.type === "range"
          ? `${question.value}${question.unit ? ` ${question.unit}` : ""}${question.min === question.max ? "" : ` (${question.min} to ${question.max})`}`
          : [question.answer, ...question.alts].join(" / ");
      return { headers: pad([answer], ""), cells: (value) => pad([text(value)], "") };
    }
    case "music": {
      const parts = [question.song && { label: "Song", part: question.song, index: 0 }, question.artist && { label: "Artist", part: question.artist, index: 1 }].filter(
        (entry): entry is { label: string; part: { answer: string; alts: string[] }; index: number } => !!entry,
      );
      return {
        headers: pad(parts.map(({ label, part }) => `${label}: ${part.answer}`), ""),
        cells: (value) => {
          const typed = Array.isArray(value) ? value : [value, undefined];
          return pad(parts.map(({ index }) => text(typed[index])), "");
        },
      };
    }
  }
}

/**
 * One night's results in the Quiz.com report layout: 4 header rows (title and questions, privacy
 * reminder and question texts, "Answer 1..4", then column headers with the option texts), one row per
 * team by place, and an "Answered count" row. Each question takes 4 answer columns and a Score column.
 * A night without teams (an import) gets the header rows only.
 */
export function buildResultsSheet(night: NightResults): SheetCell[][] {
  const blocks = night.questions.flatMap((item) => {
    const columns = questionColumns(item.question);
    return columns ? [{ ...item, ...columns }] : [];
  });
  const blank = (count: number) => Array<SheetCell>(count).fill("");
  const perQuestion = (cells: (block: (typeof blocks)[number], index: number) => SheetCell[]) => blocks.flatMap((block, index) => cells(block, index));

  const rows: SheetCell[][] = [
    [`Quiz Night Drama results: ${night.title}`, ...blank(LEAD - 1), ...perQuestion((_, index) => [...Array<SheetCell>(OPTION_COLUMNS).fill(`Question ${index + 1}`), ""])],
    [
      "Reminder: this file has team names. Handle it under the Kenya Data Protection Act, 2019.",
      ...blank(LEAD - 1),
      ...perQuestion((block) => [...Array<SheetCell>(OPTION_COLUMNS).fill(block.question.text), ""]),
    ],
    [...blank(LEAD), ...perQuestion(() => [...Array.from({ length: OPTION_COLUMNS }, (_, index) => `Answer ${index + 1}`), ""])],
    [...LEADING_HEADERS, ...perQuestion((block) => [...block.headers, "Score"])],
  ];
  if (!night.teams.length) return rows;

  const scored = new Set(blocks.map((block) => block.id));
  const answerOf = new Map(night.answers.filter((answer) => scored.has(answer.questionId)).map((answer) => [`${answer.teamId}:${answer.questionId}`, answer]));
  const marks = [...answerOf.values()].map((answer) => ({ teamId: answer.teamId, questionId: answer.questionId, mark: answer.mark, answerMs: answer.answerMs }));
  const date = reportDate(night.nightDate);
  const counts = blocks.map(() => Array<number>(OPTION_COLUMNS).fill(0));

  for (const entry of standings(night.teams, marks, scored)) {
    const given = blocks.map((block) => answerOf.get(`${entry.teamId}:${block.id}`));
    const answered = given.filter((answer): answer is ResultsAnswer => !!answer);
    const cells = blocks.flatMap((block, index) => {
      const answer = given[index];
      if (!answer) return [...blank(OPTION_COLUMNS), "-"];
      const optionCells = block.cells(submittedValue(answer.payload));
      optionCells.forEach((cell, column) => {
        if (cell !== "") counts[index][column] += 1;
      });
      return [...optionCells, pointsFor(answer.mark)];
    });
    rows.push([
      entry.name,
      "",
      "",
      "-",
      "",
      entry.rank,
      entry.score,
      Math.round(answered.reduce((sum, answer) => sum + (answer.answerMs ?? 0), 0) / 1000),
      answered.length,
      answered.filter((answer) => isMarkedCorrect(answer.mark)).length,
      date,
      ...cells,
    ]);
  }
  rows.push([...blank(LEAD - 1), "Answered count", ...blocks.flatMap((block, index) => [...counts[index].map((count, column) => (block.headers[column] ? count : "")), ""])]);
  return rows;
}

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

/** "2026-11-20 Friday trivia results.csv" (or .xlsx; "standings" for the standings CSV). */
export function resultsFileName(night: { title: string; nightDate: string }, extension: "csv" | "xlsx", kind: "results" | "standings" = "results"): string {
  return `${night.nightDate} ${cleanName(night.title) || "Quiz night"} ${kind}.${extension}`;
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
 * The three sheets each night gets in a workbook: "<night> Results" (the MyQuiz layout), "<night> Standings" and
 * "<night> Questions". The night part is cut to 19 characters so every name fits Excel's 31, and stays unique.
 */
export function nightSheetNames(nights: { title: string; nightDate: string }[]): { results: string; standings: string; questions: string }[] {
  return sheetNames(nights, 19).map((stem) => ({ results: `${stem} Results`, standings: `${stem} Standings`, questions: `${stem} Questions` }));
}
