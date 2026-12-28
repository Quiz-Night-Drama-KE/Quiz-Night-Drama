import { cellToIsoDate, cleanText } from "./text";

export type QuizComQuestion = {
  text: string;
  options: string[];
  correct: string[];
  stats: { played: number; correct: number };
};

export type QuizComExport = {
  questions: QuizComQuestion[];
  date: string;
  players: number;
};

type Cell = string | number | null | undefined;

const cell = (value: Cell): string => String(value ?? "").trim();

const isScoreColumn = (value: Cell) => /^score$/i.test(cell(value));

function blockEnd(optionRow: Cell[], start: number): number {
  let end = start;
  while (end < optionRow.length && !isScoreColumn(optionRow[end])) end++;
  return end;
}

function optionColumns(optionRow: Cell[], start: number, end: number): number[] {
  const columns: number[] = [];
  for (let column = start; column < end; column++) {
    if (cleanText(optionRow[column])) columns.push(column);
  }
  return columns;
}

function readQuestion(questionRow: Cell[], optionRow: Cell[], players: Cell[][], columns: number[]): QuizComQuestion | null {
  if (!columns.length) return null;
  const text =
    cleanText(questionRow[columns[0]]) ||
    cleanText(columns.map((column) => questionRow[column]).find((value) => cleanText(value)));
  if (!text) return null;
  const scored = (player: Cell[], column: number) => cell(player[column]) === "1";
  const answered = players.filter((player) => columns.some((column) => ["0", "1"].includes(cell(player[column]))));
  return {
    text,
    options: columns.map((column) => cleanText(optionRow[column])),
    correct: columns
      .filter((column) => players.some((player) => scored(player, column)))
      .map((column) => cleanText(optionRow[column])),
    stats: {
      played: answered.length,
      correct: answered.filter((player) => columns.some((column) => scored(player, column))).length,
    },
  };
}

export function parseQuizComExport(rows: Cell[][]): QuizComExport | null {
  const isFirstAnswerHeader = (value: Cell) => /^answer\s*1$/i.test(cell(value));
  const answerRowIndex = rows.findIndex((row) => row.some(isFirstAnswerHeader));
  if (answerRowIndex < 1 || !rows[answerRowIndex + 1]) {
    return null;
  }

  const questionRow = rows[answerRowIndex - 1];
  const optionRow = rows[answerRowIndex + 1];
  const summaryIndex = rows.findIndex(
    (row, index) => index > answerRowIndex && row.some((value) => /answered count/i.test(cell(value))),
  );
  const players = rows
    .slice(answerRowIndex + 2, summaryIndex > 0 ? summaryIndex : rows.length)
    .filter((row) => cell(row[0]));

  const dateColumn = optionRow.findIndex((value) => /^date/i.test(cell(value)));
  const date =
    dateColumn >= 0 ? cellToIsoDate(players.map((player) => player[dateColumn]).find((value) => cell(value))) : "";

  let start =
    dateColumn >= 0
      ? dateColumn + 1
      : optionRow.findIndex((value, index) => index > 0 && cell(value) && !isScoreColumn(value));

  const questions: QuizComQuestion[] = [];
  while (start >= 0 && start < optionRow.length) {
    const end = blockEnd(optionRow, start);
    const question = readQuestion(questionRow, optionRow, players, optionColumns(optionRow, start, end));
    if (question) questions.push(question);
    start = end + 1;
  }

  return questions.length ? { questions, date, players: players.length } : null;
}
