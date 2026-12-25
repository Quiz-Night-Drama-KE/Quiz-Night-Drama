import { describe, expect, it } from "vitest";
import { leaderboard, podium, standings, standingsFromTotals } from "./scoring";

const teams = [
  { id: "a", name: "Zebras" },
  { id: "b", name: "Aardvarks" },
  { id: "c", name: "مرحبا 🎉" },
  { id: "d", name: "Dingoes" },
];
const scored = new Set(["q1", "q2"]);
const mark = (teamId: string, questionId: string, correct: boolean, answerMs?: number | null) => ({ teamId, questionId, mark: { autoCorrect: correct, override: null }, answerMs });

describe("standings edge cases", () => {
  it("is empty with no teams, whatever was marked", () => {
    expect(standings([], [mark("a", "q1", true, 1)], scored)).toEqual([]);
    expect(podium([])).toEqual([]);
    expect(leaderboard([], [])).toEqual([]);
  });

  it("shares first place among everyone before anything is scored, listed by name", () => {
    const rows = standings(teams, [], scored);
    expect(rows.map((row) => row.rank)).toEqual([1, 1, 1, 1]);
    expect(rows[0].name).toBe("Aardvarks");
  });

  it("ignores marks for unknown teams and unscored questions, and treats a missing time as zero", () => {
    const rows = standings(teams, [mark("gone", "q1", true, 5), mark("a", "info", true, 5), mark("a", "q1", true, null)], scored);
    expect(rows.find((row) => row.teamId === "a")).toMatchObject({ score: 1, timeMs: 0, rank: 1 });
    expect(rows).toHaveLength(4);
  });

  it("lets more than three teams share the podium when they tie on points and time", () => {
    const rows = standings(teams, teams.map((team) => mark(team.id, "q1", true, 100)), scored);
    const places = podium(rows);
    expect(places).toHaveLength(1);
    expect(places[0].teams).toHaveLength(4);
    expect(places[0].isAheadOnTime).toBeUndefined();
  });

  it("gives no movement to a team that wasn't in the earlier standings", () => {
    const now = standings(teams, [mark("d", "q1", true, 1)], scored);
    expect(leaderboard(now, []).every((row) => row.move === 0)).toBe(true);
  });
});

describe("standingsFromTotals", () => {
  it("ranks the totals the database summed the same way standings ranks marks", () => {
    const marks = [mark("a", "q1", true, 4000), mark("b", "q1", true, 2000), mark("b", "q2", true, 1000), mark("d", "q1", true, 2000), mark("d", "q2", true, 1000)];
    const fromMarks = standings(teams, marks, scored);
    const totals = [
      { teamId: "a", score: 1, timeMs: 4000 },
      { teamId: "b", score: 2, timeMs: 3000 },
      { teamId: "d", score: 2, timeMs: 3000 },
    ];
    expect(standingsFromTotals(teams, totals)).toEqual(fromMarks);
  });

  it("gives a team with no totals zero points and a place by name", () => {
    const rows = standingsFromTotals(teams, [{ teamId: "a", score: 3, timeMs: 10 }]);
    expect(rows.map((row) => [row.name, row.score, row.rank])).toEqual([["Zebras", 3, 1], ["Aardvarks", 0, 2], ["Dingoes", 0, 2], ["مرحبا 🎉", 0, 2]]);
  });
});
