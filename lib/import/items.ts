import type { MyQuizExport } from "@/lib/import/my-quiz";
import { normalizeAnswer, parseNumber } from "@/lib/questions/normalize";
import { questionSchema } from "@/lib/questions/schema";
import type { Question, QuestionDraft, QuestionType } from "@/lib/questions/types";
import { findQuestionProblem } from "@/lib/questions/validate";
import { findDuplicate } from "./similarity";
import { type ColumnMap, splitList } from "./table";
import { cellToIsoDate, cleanText } from "./text";

export type ImportStatus = "ready" | "review" | "duplicate" | "missing";

export type ImportItem = {
  index: number;
  draft: QuestionDraft;
  /** From MyQuiz results: how many players answered, and how many got it right. */
  stats?: { played: number; correct: number };
  status: ImportStatus;
  /** Why the item needs attention; "" when it's ready. */
  reason: string;
};

type Candidate = { draft: QuestionDraft; stats?: MyQuizStats; note?: string; hasNoAnswer?: boolean; dateUsed?: string };
type MyQuizStats = { played: number; correct: number };

/** Wording that suggests the answer may have changed since the quiz was played. */
const TIME_SENSITIVE =
  /\b(current|currently|reigning|right now|latest|recent|recently|this year|today|nowadays|at the moment)\b|\bthe last (olympic|world|season|election|edition|year|tournament)/i;

const formatDay = (dateIso: string) =>
  new Date(`${dateIso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** MyQuiz questions are Button (one right option) or Checkbox (several). */
export function candidatesFromMyQuiz(quiz: MyQuizExport): Candidate[] {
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

/**
 * Sorts each candidate into ready, to review, likely duplicate (of the host's
 * library or an earlier row) or missing (no question or no answer).
 */
export function classifyCandidates(candidates: Candidate[], libraryTexts: string[]): ImportItem[] {
  const seen: string[] = [];
  return candidates.map(({ draft, stats, note = "", hasNoAnswer }, index) => {
    const text = draft.text ?? "";
    const base = { index, draft, ...(stats ? { stats } : {}) };
    if (!text) return { ...base, status: "missing", reason: "This row has no question text." };
    if (hasNoAnswer) return { ...base, status: "missing", reason: "The answer is missing. Add it to import this question." };

    const duplicate = findDuplicate(text, libraryTexts) ?? findDuplicate(text, seen);
    if (duplicate) {
      return { ...base, status: "duplicate", reason: `Looks like a question already in your library: “${duplicate}”` };
    }
    seen.push(text);

    const problem = findQuestionProblem(draft);
    if (note || problem) return { ...base, status: "review", reason: note || `${problem} Fix it before approving.` };
    return { ...base, status: "ready", reason: "" };
  });
}

/** A complete, valid question from an import draft, or null when something's still missing. */
export function completeQuestion(draft: QuestionDraft): Question | null {
  if (findQuestionProblem(draft)) return null;
  const parsed = questionSchema.safeParse({
    ...draft,
    ...(draft.type === "typeanswer" ? { alts: draft.alts ?? [] } : {}),
    ...(draft.type === "info" ? { body: draft.body ?? "" } : {}),
  });
  return parsed.success ? parsed.data : null;
}

export function defaultQuizTitle(dateIso: string): string {
  return dateIso ? `Quiz on ${formatDay(dateIso)}` : "Imported quiz";
}

/**
 * Which option a new correct answer takes the place of when it isn't among the options:
 * a wrong option, keeping the old answer as a tempting distractor (the last wrong one), or the
 * old answer itself if every other option is needed. undefined when the answer is already an option.
 */
export function optionToReplace(options: string[], newAnswer: string, oldAnswer = ""): string | undefined {
  if (options.includes(newAnswer)) return undefined;
  return options.findLast((option) => option !== oldAnswer) ?? options.at(-1);
}

/** Sets a multiple-choice question's answer, swapping it into the options if it isn't there yet. */
export function withNewAnswer(draft: QuestionDraft, newAnswer: string): QuestionDraft {
  const answer = newAnswer.trim();
  if (draft.type !== "button") return { ...draft, answer };
  const options = draft.options ?? [];
  const replaced = optionToReplace(options, answer, draft.answer);
  return { ...draft, answer, options: replaced === undefined ? options : options.map((option) => (option === replaced ? answer : option)) };
}
