export type MyQuizQuestion = {
  text: string;
  options: string[];
  /** Options at least one player picked and scored on. Empty when nobody got it right. */
  correct: string[];
  stats: { played: number; correct: number };
};

export type MyQuizExport = {
  questions: MyQuizQuestion[];
  /** The date the quiz was played, as "YYYY-MM-DD", or "" when the export has none. */
  date: string;
  players: number;
};

type Cell = string | number | null | undefined;

const cleanText = (value: Cell): string =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .replace(/ ([?.,!:;])/g, "$1")
    .trim();

const cell = (value: Cell): string => String(value ?? "").trim();

function toIsoDate(value: Cell): string {
  const text = cell(value);
  if (!text) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const isScoreColumn = (value: Cell) => /^score$/i.test(cell(value));

/** The first "Score" column at or after start, or the row's end. */
function blockEnd(optionRow: Cell[], start: number): number {
  let end = start;
  while (end < optionRow.length && !isScoreColumn(optionRow[end])) end++;
  return end;
}

/** Columns in [start, end) that hold an option text. */
function optionColumns(optionRow: Cell[], start: number, end: number): number[] {
  const columns: number[] = [];
  for (let column = start; column < end; column++) {
    if (cleanText(optionRow[column])) columns.push(column);
  }
  return columns;
}

/** One question from its option columns, with the correct options worked out from what scored. */
function readQuestion(questionRow: Cell[], optionRow: Cell[], players: Cell[][], columns: number[]): MyQuizQuestion | null {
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

/**
 * Reads a MyQuiz results export. Its layout: a row of "Answer 1..n" headers, the
 * question text in the row above it, the option texts in the row below it, then one
 * row per player where 1 means picked and right, 0 means picked and wrong.
 * The correct answers are worked out from which options scored. Player names and
 * emails are never returned. Returns null when the rows aren't a MyQuiz export.
 */
export function parseMyQuizExport(rows: Cell[][]): MyQuizExport | null {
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
    dateColumn >= 0 ? toIsoDate(players.map((player) => player[dateColumn]).find((value) => cell(value))) : "";

  // Each question's options run from after "Date" (or the previous "Score") up to the next "Score" column.
  // Read the blocks from the options row: some CSV exports shift the "Answer n" row by a cell.
  let start =
    dateColumn >= 0
      ? dateColumn + 1
      : optionRow.findIndex((value, index) => index > 0 && cell(value) && !isScoreColumn(value));

  const questions: MyQuizQuestion[] = [];
  while (start >= 0 && start < optionRow.length) {
    const end = blockEnd(optionRow, start);
    const question = readQuestion(questionRow, optionRow, players, optionColumns(optionRow, start, end));
    if (question) questions.push(question);
    start = end + 1;
  }

  return questions.length ? { questions, date, players: players.length } : null;
}
