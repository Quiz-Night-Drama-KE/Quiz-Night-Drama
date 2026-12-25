import { isMarkedCorrect, pointsFor, standings } from "@/lib/live/scoring";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import type { NightResults, ResultsAnswer, ResultsQuestion, SheetCell } from "./resultsSheet";

const TYPE_LABELS: Record<string, string> = {
  button: "Multiple choice",
  checkbox: "Select all that apply",
  reorder: "Put in order",
  typeanswer: "Type the answer",
  range: "Closest number",
  music: "Music",
};

const seconds = (ms: number, digits = 1): number => Number((ms / 1000).toFixed(digits));

/** The scored questions (info slides left out), each with its round's label, like "Round 2: Geography". */
function scoredQuestions(night: NightResults): (ResultsQuestion & { roundLabel: string })[] {
  return night.questions
    .filter((item) => item.question.type !== "info")
    .map((item) => ({ ...item, roundLabel: item.round ? `Round ${item.round.number}: ${item.round.topic}` : "Round 1" }));
}

/** What a team gave, as text: the option, the ticked options, their order, or what they typed. */
export function answerText(question: Question, payload: unknown): string {
  const value = payload && typeof payload === "object" && "value" in payload ? (payload as { value: unknown }).value : undefined;
  const plain = (entry: unknown) => (typeof entry === "string" || typeof entry === "number" ? String(entry).trim() : "");
  switch (question.type) {
    case "checkbox":
      return Array.isArray(value) ? value.map(plain).filter(Boolean).join("; ") : "";
    case "reorder":
      return Array.isArray(value) ? value.map((item, index) => `${index + 1}. ${plain(item)}`).join("; ") : "";
    case "music": {
      const typed = Array.isArray(value) ? value : [value];
      return [question.song && typed[0] != null && `Song: ${plain(typed[0])}`, question.artist && typed[1] != null && `Artist: ${plain(typed[1])}`].filter(Boolean).join("; ");
    }
    default:
      return plain(value);
  }
}

/**
 * One night's results, building on the MyQuiz report: three header rows across the question columns
 * (round and number, the question, the correct answer and its points), then one row per team by place.
 * Each team row starts with Place, Team, one column per round, Total, Correct answers, Answers given,
 * Time on correct answers (s), Flags raised and Flags upheld, then each question's Answer and Points
 * ("-" when the team didn't answer). A last row says how many teams got each question right.
 * Team names only: no emails, cities or consent columns. A night without teams gets the header rows.
 */
export function buildResultsSheet(night: NightResults): SheetCell[][] {
  const questions = scoredQuestions(night);
  const rounds = [...new Set(questions.map((item) => item.roundLabel))];
  const lead: SheetCell[] = [
    "Place",
    "Team",
    ...rounds,
    "Total",
    "Correct answers",
    "Answers given",
    "Time on correct answers (s)",
    "Flags raised",
    "Flags upheld",
  ];
  const blank = (count: number) => Array<SheetCell>(count).fill("");
  const roundNumber = new Map<string, number>();
  const rows: SheetCell[][] = [
    [`Quiz Night Drama results: ${night.title} (${night.nightDate})`, ...blank(lead.length - 1), ...questions.flatMap((item) => {
      const number = (roundNumber.get(item.roundLabel) ?? 0) + 1;
      roundNumber.set(item.roundLabel, number);
      return [`${item.roundLabel}, question ${number}`, ""];
    })],
    ["Team names only. Handle this file under the Kenya Data Protection Act, 2019.", ...blank(lead.length - 1), ...questions.flatMap((item) => [item.question.text, ""])],
    [...blank(lead.length), ...questions.flatMap((item) => [`Correct: ${describeAnswer(item.question)}`, `Worth ${maxPointsOf(item.question) * item.multiplier}`])],
    [...lead, ...questions.flatMap(() => ["Answer", "Points"])],
  ];
  if (!night.teams.length) return rows;

  const roundOf = new Map(questions.map((item) => [item.id, item.roundLabel]));
  const scored = new Set(roundOf.keys());
  const given = night.answers.filter((answer) => scored.has(answer.questionId));
  const answerOf = new Map(given.map((answer) => [`${answer.teamId}:${answer.questionId}`, answer]));
  const marks = given.map((answer) => ({ teamId: answer.teamId, questionId: answer.questionId, mark: answer.mark, answerMs: answer.answerMs }));
  const disputes = (night.disputes ?? []).filter((dispute) => scored.has(dispute.questionId));

  for (const entry of standings(night.teams, marks, scored)) {
    const mine = given.filter((answer) => answer.teamId === entry.teamId);
    const perRound = rounds.map((round) => mine.filter((answer) => roundOf.get(answer.questionId) === round).reduce((sum, answer) => sum + pointsFor(answer.mark), 0));
    const flags = disputes.filter((dispute) => dispute.teamId === entry.teamId);
    rows.push([
      entry.rank,
      entry.name,
      ...perRound,
      entry.score,
      mine.filter((answer) => isMarkedCorrect(answer.mark)).length,
      mine.length,
      seconds(entry.timeMs),
      flags.length,
      flags.filter((dispute) => dispute.status === "awarded").length,
      ...questions.flatMap((item) => {
        const answer = answerOf.get(`${entry.teamId}:${item.id}`);
        return answer ? [answerText(item.question, answer.payload), pointsFor(answer.mark)] : ["", "-"];
      }),
    ]);
  }
  rows.push([
    ...blank(lead.length - 1),
    "Teams right",
    ...questions.flatMap((item) => {
      const answers = given.filter((answer) => answer.questionId === item.id);
      return [`${answers.filter((answer) => isMarkedCorrect(answer.mark)).length} of ${answers.length}`, ""];
    }),
  ]);
  return rows;
}

/**
 * One row per scored question: Round, #, Question, Type, Correct answer, Points available (the
 * double-points bonus included), Teams answered, Teams right, % right, Average answer time (s),
 * Fastest right team, Flags. Result columns stay blank for a night without teams.
 */
export function buildQuestionsSheet(night: NightResults): SheetCell[][] {
  const rows: SheetCell[][] = [
    [
      "Round",
      "#",
      "Question",
      "Type",
      "Correct answer",
      "Points available",
      "Teams answered",
      "Teams right",
      "% right",
      "Average answer time (s)",
      "Fastest right team",
      "Flags",
    ],
  ];
  const teamName = new Map(night.teams.map((team) => [team.id, team.name]));
  const hasResults = night.teams.length > 0;
  const byQuestion = new Map<string, ResultsAnswer[]>();
  for (const answer of night.answers) byQuestion.set(answer.questionId, [...(byQuestion.get(answer.questionId) ?? []), answer]);

  scoredQuestions(night).forEach((item, index) => {
    const answers = byQuestion.get(item.id) ?? [];
    const right = answers.filter((answer) => isMarkedCorrect(answer.mark));
    const timed = answers.filter((answer) => answer.answerMs != null);
    const fastest = right.filter((answer) => answer.answerMs != null).sort((a, b) => a.answerMs! - b.answerMs!)[0];
    const flags = (night.disputes ?? []).filter((dispute) => dispute.questionId === item.id).length;
    rows.push([
      item.roundLabel,
      index + 1,
      item.question.text,
      TYPE_LABELS[item.question.type] ?? item.question.type,
      describeAnswer(item.question),
      maxPointsOf(item.question) * item.multiplier,
      hasResults ? answers.length : "",
      hasResults ? right.length : "",
      hasResults && answers.length ? Math.round((right.length / answers.length) * 100) : "",
      timed.length ? seconds(timed.reduce((sum, answer) => sum + answer.answerMs!, 0) / timed.length) : "",
      fastest ? (teamName.get(fastest.teamId) ?? "") : "",
      hasResults ? flags : "",
    ]);
  });
  return rows;
}
