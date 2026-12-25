import type { QuizComExport } from "@/lib/import/quizCom";
import { normalizeAnswer, parseNumber } from "@/lib/questions/normalize";
import type { QuestionDraft, QuestionType } from "@/lib/questions/types";
import { type ColumnMap, splitList } from "./table";
import { formatDay } from "@/lib/nights/dates";
import { cellToIsoDate, cleanText } from "./text";

export type Candidate = { draft: QuestionDraft; stats?: QuizComStats; note?: string; hasNoAnswer?: boolean; dateUsed?: string };
type QuizComStats = { played: number; correct: number };

/** Wording that suggests the answer may have changed since the quiz was played. */
const TIME_SENSITIVE =
  /\b(current|currently|reigning|right now|latest|recent|recently|this year|today|nowadays|at the moment)\b|\bthe last (olympic|world|season|election|edition|year|tournament)/i;

/** Quiz.com questions are Button (one right option) or Checkbox (several). */
export function candidatesFromQuizCom(quiz: QuizComExport): Candidate[] {
  return quiz.questions.map((question) => {
    const isCheckbox = question.correct.length > 1;
    const draft: QuestionDraft = isCheckbox
      ? { type: "checkbox", text: question.text, options: question.options, answers: question.correct }
      : { type: "button", text: question.text, options: question.options, answer: question.correct[0] ?? "" };
    let note = "";
    if (!question.correct.length) {
      note = "No player got this right in the export, so the correct option is unknown. Pick the answer.";
    } else if (TIME_SENSITIVE.test(question.text)) {
      const when = quiz.date ? `on ${formatDay(quiz.date)}` : "when this was played";
      note = `Time-sensitive: “${question.correct.join(" + ")}” was right ${when}. Check it’s still true.`;
    }
    return { draft, stats: question.stats, note };
  });
}

function typeFromLabel(label: string): QuestionType | "" {
  const value = label.toLowerCase();
  if (/check|multi.?answer|multiple correct/.test(value)) return "checkbox";
  if (/order|sort|sequence/.test(value)) return "reorder";
  if (/range|number|numeric/.test(value)) return "range";
  if (/info|slide|announce/.test(value)) return "info";
  if (/button|mc|multiple|choice|single/.test(value)) return "button";
  if (/type|open|text|written/.test(value)) return "typeanswer";
  return "";
}

/** Collapses whitespace first, so the punctuation pass only ever sees single spaces. */
/** The type a row implies when the file has no type column: options mean Button or Checkbox. */
function inferType(options: string[], answer: string): QuestionType {
  if (!options.length) return "typeanswer";
  return splitList(answer).length > 1 ? "checkbox" : "button";
}

/** A plain question table: one question per row, in the columns the host matched. */
export function candidatesFromTable(rows: string[][], map: ColumnMap): Candidate[] {
  return rows.map((row) => {
    const cell = (field: keyof ColumnMap) => (map[field] === null ? "" : String(row[map[field]] ?? "").trim());
    const text = cleanText(cell("question"));
    const answer = cell("answer");
    const options = splitList(cell("options")).slice(0, 4);
    const matchOption = (value: string) => options.find((option) => normalizeAnswer(option) === normalizeAnswer(value));

    const type = typeFromLabel(cell("type")) || inferType(options, answer);
    let draft: QuestionDraft;
    switch (type) {
      case "button":
        draft = { type, text, options, answer: matchOption(answer) ?? answer };
        break;
      case "checkbox":
        draft = { type, text, options, answers: splitList(answer).map((value) => matchOption(value) ?? value) };
        break;
      case "reorder":
        draft = { type, text, items: options.length ? options : splitList(answer) };
        break;
      case "range": {
        const value = parseNumber(answer);
        draft = { type, text, value, min: value, max: value };
        break;
      }
      case "info":
        draft = { type, text, body: answer };
        break;
      default:
        draft = { type: "typeanswer", text, answer, alts: splitList(cell("alternatives")) };
    }
    const note = TIME_SENSITIVE.test(text) ? "Time-sensitive wording. Check the answer is still true." : "";
    return { draft, note, hasNoAnswer: type !== "info" && !answer && !options.length, dateUsed: cellToIsoDate(cell("date_used")) };
  });
}

/** The date most rows were used on, for a table without a quiz date of its own. */
export function mostCommonDate(rows: string[][], map: ColumnMap): string {
  const counts = new Map<string, number>();
  for (const candidate of candidatesFromTable(rows, map)) {
    if (candidate.dateUsed) counts.set(candidate.dateUsed, (counts.get(candidate.dateUsed) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
