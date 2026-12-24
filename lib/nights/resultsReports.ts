import { isMarkedCorrect, pointsFor, standings } from "@/lib/live/scoring";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer } from "@/lib/questions/storage";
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

/**
 * Standings by round, for the host (team names only): Place, Team, one column per round with that
 * round's points, Total, Time on correct answers (s), Correct answers, Answers given, Flags raised,
 * Flags upheld. A night without teams gets the header row only. Ranking and time follow the live game's rule.
 */
export function buildStandingsSheet(night: NightResults): SheetCell[][] {
  const questions = scoredQuestions(night);
  const rounds = [...new Set(questions.map((item) => item.roundLabel))];
  const headers: SheetCell[] = [
    "Place",
    "Team",
    ...rounds,
    "Total",
    "Time on correct answers (s)",
    "Correct answers",
    "Answers given",
    "Flags raised",
    "Flags upheld",
  ];
  const rows: SheetCell[][] = [headers];
  const roundOf = new Map(questions.map((item) => [item.id, item.roundLabel]));
  const scored = new Set(roundOf.keys());
  const given = night.answers.filter((answer) => scored.has(answer.questionId));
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
      seconds(entry.timeMs),
      mine.filter((answer) => isMarkedCorrect(answer.mark)).length,
      mine.length,
      flags.length,
      flags.filter((dispute) => dispute.status === "awarded").length,
    ]);
  }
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
