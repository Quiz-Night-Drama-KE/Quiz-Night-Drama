import { describe, expect, it } from "vitest";
import { csvField, resultsCsv, resultsFileName } from "./resultsCsv";
import type { RoundResults, Standing } from "./scoring";

const standings: Standing[] = [
  { teamId: "a", name: 'The "Brain", Trust', score: 5, timeMs: 12340, rank: 1 },
  { teamId: "b", name: "=SUM(A1)", score: 3, timeMs: 0, rank: 2 },
];
const round = (roundNumber: number, topic: string, scores: [number, number]): RoundResults => ({
  roundNumber,
  topic,
  questionCount: 2,
  isFinalRound: false,
  rows: [
    { teamId: "b", name: "=SUM(A1)", rank: 2, results: [], roundScore: scores[1], total: null },
    { teamId: "a", name: "x", rank: 1, results: [], roundScore: scores[0], total: null },
  ],
});

describe("resultsCsv", () => {
  it("escapes commas, quotes, line breaks and formulas", () => {
    expect(csvField("plain")).toBe("plain");
    expect(csvField('a "b", c')).toBe('"a ""b"", c"');
    expect(csvField("one\ntwo")).toBe('"one\ntwo"');
    expect(csvField("=1+1")).toBe("'=1+1");
    expect(csvField(-2)).toBe("-2");
  });

  it("lists standings with a column per round, matching teams by id", () => {
    const csv = resultsCsv(standings, [round(0, "Geography", [3, 1]), round(1, "Music, hits", [2, 2])]);
    expect(csv.split("\r\n")).toEqual([
      'Rank,Team,Points,Time on correct answers (s),Round 1: Geography,"Round 2: Music, hits"',
      '1,"The ""Brain"", Trust",5,12.3,3,2',
      "2,'=SUM(A1),3,0.0,1,2",
      "",
    ]);
  });

  it("works with no rounds or teams", () => {
    expect(resultsCsv([], [])).toBe("Rank,Team,Points,Time on correct answers (s)\r\n");
  });

  it("builds a safe file name from the night title", () => {
    expect(resultsFileName("Friday trivia")).toBe("Friday trivia results.csv");
    expect(resultsFileName('A/B: "C"')).toBe("A B C results.csv");
    expect(resultsFileName("  ")).toBe("Quiz night results.csv");
  });
});

describe("CSV formula guard edges", () => {
  it("guards every formula starter, including full team names a player could type", () => {
    for (const name of ["=1+1", "+254", "-2+3", "@SUM(A1)", "\tx"]) expect(csvField(name)).toBe(`'${name}`);
    expect(csvField('=HYPERLINK("http://x","y")')).toBe('"\'=HYPERLINK(""http://x"",""y"")"');
  });

  it("leaves numbers, emoji, right-to-left text and empty strings alone", () => {
    expect(csvField(-5)).toBe("-5");
    expect(csvField("🎉 مرحبا")).toBe("🎉 مرحبا");
    expect(csvField("")).toBe("");
  });

  it("falls back to a default file name when the title has nothing usable", () => {
    expect(resultsFileName('//::**')).toBe("Quiz night results.csv");
  });
});
