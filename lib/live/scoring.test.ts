import { describe, expect, it } from "vitest";
import { leaderboard, podium, rankByScore, roundResults, type Standing } from "./scoring";

const teams = [
  { id: "a", name: "Brainiacs" },
  { id: "b", name: "Cheetahs" },
  { id: "c", name: "Dolphins" },
];
const rounds = [
  { number: 0, topic: "Geography", questions: [{ id: "q1", isScored: true }, { id: "s1", isScored: false }, { id: "q2", isScored: true }] },
  { number: 1, topic: "Music", questions: [{ id: "q3", isScored: true }] },
];
const right = { autoCorrect: true, override: null };
const wrong = { autoCorrect: false, override: null };
const answers = [
  { teamId: "a", questionId: "q1", ...right },
  { teamId: "a", questionId: "q2", ...right },
  { teamId: "b", questionId: "q1", ...wrong },
  { teamId: "b", questionId: "q2", autoCorrect: false, override: true },
  { teamId: "b", questionId: "s1", ...right },
  { teamId: "b", questionId: "q3", ...right },
  { teamId: "c", questionId: "q3", ...right },
];

describe("rankByScore", () => {
  it("ranks highest first, ties share a rank and are listed by name", () => {
    const ranked = rankByScore(
      [
        { name: "Cheetahs", points: 3 },
        { name: "Brainiacs", points: 3 },
        { name: "Dolphins", points: 5 },
        { name: "Eagles", points: 1 },
      ],
      (entry) => entry.points,
    );
    expect(ranked.map((entry) => [entry.name, entry.rank])).toEqual([
      ["Dolphins", 1],
      ["Brainiacs", 2],
      ["Cheetahs", 2],
      ["Eagles", 4],
    ]);
  });
});

describe("roundResults", () => {
  it("only covers marked rounds, skips info slides and marks missing answers", () => {
    const [first, ...rest] = roundResults(teams, rounds, answers, 1);
    expect(rest).toEqual([]);
    expect(first).toMatchObject({ roundNumber: 0, topic: "Geography", questionCount: 2, isFinalRound: false });
    expect(first.rows).toMatchObject([
      { teamId: "a", name: "Brainiacs", rank: 1, results: ["correct", "correct"], roundScore: 2, total: 2 },
      { teamId: "b", name: "Cheetahs", rank: 2, results: ["wrong", "correct"], roundScore: 1, total: 1 },
      { teamId: "c", name: "Dolphins", rank: 3, results: ["none", "none"], roundScore: 0, total: 0 },
    ]);
  });

  it("ranks each round by that round's score alone and hides totals after the final round", () => {
    const second = roundResults(teams, rounds, answers, 2)[1];
    expect(second.isFinalRound).toBe(true);
    expect(second.rows).toMatchObject([
      { teamId: "b", name: "Cheetahs", rank: 1, results: ["correct"], roundScore: 1, total: null },
      { teamId: "c", name: "Dolphins", rank: 1, results: ["correct"], roundScore: 1, total: null },
      { teamId: "a", name: "Brainiacs", rank: 3, results: ["none"], roundScore: 0, total: null },
    ]);
  });

  it("carries each team's avatar and colour for the venue screen", () => {
    const withBadges = teams.map((team, index) => ({ ...team, avatar: index + 4, colour: index }));
    const [first] = roundResults(withBadges, rounds, answers, 1);
    expect(first.rows.find((row) => row.name === "Cheetahs")).toMatchObject({ avatar: 5, colour: 1 });
  });

  it("keeps running totals across rounds before the final one", () => {
    const threeRounds = [...rounds, { number: 2, topic: "Film", questions: [{ id: "q4", isScored: true }] }];
    const second = roundResults(teams, threeRounds, answers, 2)[1];
    expect(second.isFinalRound).toBe(false);
    expect(second.rows.map((row) => [row.name, row.total])).toEqual([
      ["Cheetahs", 2],
      ["Dolphins", 1],
      ["Brainiacs", 2],
    ]);
  });
});

describe("podium", () => {
  const standing = (name: string, score: number, rank: number): Standing => ({ teamId: name, name, score, timeMs: 0, rank });

  it("takes the top three scores, with tied teams sharing a place", () => {
    expect(podium([standing("A", 9, 1), standing("B", 7, 2), standing("C", 7, 2), standing("D", 5, 4), standing("E", 3, 5)])).toEqual([
      { place: 1, label: "Winner", teams: ["A"], score: 9 },
      { place: 2, label: "1st runner-up", teams: ["B", "C"], score: 7 },
      { place: 3, label: "2nd runner-up", teams: ["D"], score: 5 },
    ]);
  });

  it("has fewer places when teams tie or few played", () => {
    expect(podium([standing("A", 4, 1), standing("B", 4, 1)])).toEqual([{ place: 1, label: "Winner", teams: ["A", "B"], score: 4 }]);
    expect(podium([])).toEqual([]);
  });
});

describe("partial points", () => {
  it("follows the host first, then the automatic points, falling back to 1 for a right answer", async () => {
    const { pointsFor, isMarkedCorrect } = await import("./scoring");
    expect(pointsFor({ autoCorrect: true, override: null })).toBe(1);
    expect(pointsFor({ autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 })).toBe(1);
    expect(pointsFor({ autoCorrect: false, override: true, autoPoints: 1, maxPoints: 2 })).toBe(2);
    expect(pointsFor({ autoCorrect: true, override: null, autoPoints: 2, overridePoints: 1, maxPoints: 2 })).toBe(1);
    expect(isMarkedCorrect({ autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 })).toBe(false);
    expect(isMarkedCorrect({ autoCorrect: true, override: null, autoPoints: 2, maxPoints: 2 })).toBe(true);
  });

  it("adds points into standings and shows half-right answers in round results", async () => {
    const { roundResults, standings } = await import("./scoring");
    const teams = [{ id: "a", name: "Alpha" }, { id: "b", name: "Bravo" }];
    const marks = [
      { teamId: "a", questionId: "m", mark: { autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 } },
      { teamId: "b", questionId: "m", mark: { autoCorrect: true, override: null, autoPoints: 2, maxPoints: 2 } },
    ];
    expect(standings(teams, marks, new Set(["m"])).map((entry) => [entry.name, entry.score])).toEqual([["Bravo", 2], ["Alpha", 1]]);
    const [round] = roundResults(teams, [{ number: 0, topic: "Music", questions: [{ id: "m", isScored: true }] }], marks.map(({ teamId, questionId, mark }) => ({ teamId, questionId, ...mark })), 1);
    expect(round.rows.map((row) => [row.name, row.results[0], row.roundScore])).toEqual([["Bravo", "correct", 2], ["Alpha", "partial", 1]]);
  });
});

describe("leaderboard", () => {
  const standing = (name: string, score: number, timeMs: number, rank: number): Standing => ({ teamId: name, name, score, timeMs, rank });

  it("shows how far each team moved since the last question", () => {
    const before = [standing("A", 3, 0, 1), standing("B", 2, 0, 2), standing("C", 1, 0, 3)];
    const now = [standing("C", 4, 0, 1), standing("A", 3, 0, 2), standing("B", 2, 0, 3)];
    expect(leaderboard(now, before).map(({ name, move }) => [name, move])).toEqual([["C", 2], ["A", -1], ["B", -1]]);
  });

  it("gives the time gap only to a team level on points with the team above", () => {
    const now = [standing("A", 5, 30_000, 1), standing("B", 5, 33_100, 2), standing("C", 4, 1000, 3)];
    expect(leaderboard(now, now).map(({ name, behindMs }) => [name, behindMs])).toEqual([["A", null], ["B", 3100], ["C", null]]);
  });
});

describe("podium on level points", () => {
  it("marks a place won on answer time", () => {
    const standing = (name: string, score: number, rank: number): Standing => ({ teamId: name, name, score, timeMs: rank * 1000, rank });
    const places = podium([standing("A", 9, 1), standing("B", 9, 2), standing("C", 5, 3)]);
    expect(places.map((place) => [place.teams, !!place.isAheadOnTime])).toEqual([[["A"], true], [["B"], false], [["C"], false]]);
  });
});
