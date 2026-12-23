import { describe, expect, it } from "vitest";
import { buildQuestionsSheet, buildStandingsSheet } from "./resultsReports";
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

describe("buildStandingsSheet", () => {
  it("lists a column per round with its points, then totals, time, counts and flags", () => {
    expect(buildStandingsSheet(night)).toEqual([
      ["Place", "Team", "Round 1: Kenya", "Round 2: Science", "Total", "Time on correct answers (s)", "Correct answers", "Answers given", "Flags raised", "Flags upheld"],
      [1, "Smarty Pints", 1, 2, 3, 5, 2, 2, 1, 0],
      [2, "Quizzly Bears", 1, 0, 1, 4, 1, 2, 1, 1],
    ]);
  });

  it("gives a night without teams the header row only, and has no personal columns", () => {
    const rows = buildStandingsSheet({ ...night, teams: [], answers: [], disputes: [] });
    expect(rows).toHaveLength(1);
    expect(rows[0].join(" ")).not.toMatch(/email|city|ip|device/i);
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
  it("names three sheets per night within 31 characters, unique across a workbook", () => {
    const nights = [
      { title: "A very long quiz night title", nightDate: "2026-11-20" },
      { title: "A very long quiz night title", nightDate: "2026-11-20" },
    ];
    const names = nightSheetNames(nights).flatMap((entry) => [entry.results, entry.standings, entry.questions]);
    expect(names).toHaveLength(6);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(6);
    expect(names.every((name) => name.length <= 31)).toBe(true);
    expect(names[0]).toMatch(/Results$/);
    expect(sheetNames(nights, 19)[1]).toMatch(/\(2\)$/);
  });
});
