import { describe, expect, it } from "vitest";
import { answerText, buildQuestionsSheet, buildResultsSheet } from "./resultsReports";
import { csvCell, nightSheetNames, type NightResults, sheetNames, toCsv } from "./resultsSheet";

const right = { autoCorrect: true, override: null };
const wrong = { autoCorrect: false, override: null };
const choice = (text: string, answer: string) => ({ type: "button" as const, text, options: ["A", "B", "C", "D"], answer });

const night: NightResults = {
  title: "Friday trivia",
  nightDate: "2026-11-20",
  questions: [
    { id: "q1", question: choice("First?", "A"), multiplier: 1, round: { number: 1, topic: "Kenya" } },
    { id: "info", question: { type: "info", text: "Break", body: "" }, multiplier: 1, round: { number: 1, topic: "Kenya" } },
    { id: "q2", question: choice("=Second?", "B"), multiplier: 2, round: { number: 2, topic: "Science" } },
  ],
  teams: [
    { id: "t1", name: "Quizzly Bears" },
    { id: "t2", name: "Smarty Pints" },
  ],
  answers: [
    { teamId: "t1", questionId: "q1", payload: { value: "A" }, mark: { ...right, maxPoints: 1 }, answerMs: 4000 },
    { teamId: "t2", questionId: "q1", payload: { value: "A" }, mark: { ...right, maxPoints: 1 }, answerMs: 2000 },
    { teamId: "t1", questionId: "q2", payload: { value: "C" }, mark: { ...wrong, maxPoints: 2 }, answerMs: 6000 },
    { teamId: "t2", questionId: "q2", payload: { value: "B" }, mark: { autoCorrect: true, override: null, autoPoints: 2, maxPoints: 2 }, answerMs: 3000 },
  ],
  disputes: [
    { teamId: "t1", questionId: "q2", status: "awarded" },
    { teamId: "t2", questionId: "q1", status: "kept" },
  ],
};

describe("buildResultsSheet", () => {
  const rows = buildResultsSheet(night);

  it("heads each question with its round, text, correct answer and points, then Answer and Points columns", () => {
    expect(rows[0][0]).toBe("Quiz Night Drama results: Friday trivia (2026-11-20)");
    expect(rows[0].slice(10)).toEqual(["Round 1: Kenya, question 1", "", "Round 2: Science, question 1", ""]);
    expect(rows[1].slice(10)).toEqual(["First?", "", "=Second?", ""]);
    expect(rows[2].slice(10)).toEqual(["Correct: A", "Worth 1", "Correct: B", "Worth 2"]);
    expect(rows[3]).toEqual([
      "Place", "Team", "Round 1: Kenya", "Round 2: Science", "Total", "Correct answers", "Answers given", "Time on correct answers (s)", "Flags raised", "Flags upheld",
      "Answer", "Points", "Answer", "Points",
    ]);
  });

  it("lists teams by place with points per round, totals, flags and every answer given", () => {
    expect(rows[4]).toEqual([1, "Smarty Pints", 1, 2, 3, 2, 2, 5, 1, 0, "A", 1, "B", 2]);
    expect(rows[5]).toEqual([2, "Quizzly Bears", 1, 0, 1, 1, 2, 4, 1, 1, "A", 1, "C", 0]);
  });

  it("ends with how many teams got each question right", () => {
    expect(rows[6].slice(9)).toEqual(["Teams right", "2 of 2", "", "1 of 2", ""]);
  });

  it("gives a night without teams the header rows only, and has no personal columns", () => {
    const empty = buildResultsSheet({ ...night, teams: [], answers: [], disputes: [] });
    expect(empty).toHaveLength(4);
    expect(empty[3].join(" ")).not.toMatch(/email|city|consent|ip|device/i);
  });
});

describe("answerText", () => {
  it("writes every question type's answer as text", () => {
    expect(answerText({ type: "checkbox", text: "", options: ["A", "B", "C"], answers: ["A"] }, { value: ["A", "C"] })).toBe("A; C");
    expect(answerText({ type: "reorder", text: "", items: ["X", "Y"] } as never, { value: ["Y", "X"] })).toBe("1. Y; 2. X");
    expect(answerText({ type: "typeanswer", text: "", answer: "Tana", alts: [] }, { value: " tana " })).toBe("tana");
    expect(answerText({ type: "range", text: "", value: 5, min: 0, max: 10 } as never, { value: 7 })).toBe("7");
    expect(answerText(choice("?", "A"), null)).toBe("");
  });
});

describe("buildQuestionsSheet", () => {
  const rows = buildQuestionsSheet(night);

  it("has one row per scored question with points incl. the bonus, counts, timing and fastest right team", () => {
    expect(rows[0]).toEqual(["Round", "#", "Question", "Type", "Correct answer", "Points available", "Teams answered", "Teams right", "% right", "Average answer time (s)", "Fastest right team", "Flags"]);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toEqual(["Round 1: Kenya", 1, "First?", "Multiple choice", "A", 1, 2, 2, 100, 3, "Smarty Pints", 1]);
    expect(rows[2]).toEqual(["Round 2: Science", 2, "=Second?", "Multiple choice", "B", 2, 2, 1, 50, 4.5, "Smarty Pints", 1]);
  });

  it("leaves result columns blank for a night without teams", () => {
    const imported = buildQuestionsSheet({ ...night, teams: [], answers: [], disputes: [] });
    expect(imported[1].slice(6)).toEqual(["", "", "", "", "", ""]);
  });

  it("guards formulas in CSV like the other cells", () => {
    expect(csvCell(rows[2][2])).toBe("'=Second?");
    expect(toCsv(rows)).toContain("'=Second?");
  });
});

describe("nightSheetNames", () => {
  it("names two sheets per night within 31 characters, unique across a workbook", () => {
    const nights = [
      { title: "A very long quiz night title", nightDate: "2026-11-20" },
      { title: "A very long quiz night title", nightDate: "2026-11-20" },
    ];
    const names = nightSheetNames(nights).flatMap((entry) => [entry.results, entry.questions]);
    expect(names).toHaveLength(4);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(4);
    expect(names.every((name) => name.length <= 31)).toBe(true);
    expect(names[0]).toMatch(/Results$/);
    expect(sheetNames(nights, 19)[1]).toMatch(/\(2\)$/);
  });
});
