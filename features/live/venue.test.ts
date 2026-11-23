import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

import type { HostGame } from "./queries";
import { currentQuestion, fastestTeams, isLocalHost, leaderboardRows, LEADERBOARD_SIZE } from "./venue";

describe("isLocalHost", () => {
  it("treats this computer and private network addresses as local (served over http)", () => {
    for (const host of ["localhost:3000", "192.168.100.26:3000", "10.0.0.5", "172.20.1.4:3000", "rachels-mac.local:3000", "127.0.0.1:3100"]) {
      expect(isLocalHost(host)).toBe(true);
    }
  });

  it("treats public addresses as https", () => {
    for (const host of ["quiznightdrama.co.ke", "172.32.0.1", "192.169.0.1", "app.vercel.app"]) {
      expect(isLocalHost(host)).toBe(false);
    }
  });
});

describe("currentQuestion", () => {
  const game = (secondsLeft: number | null) =>
    ({
      phase: "question",
      currentRound: 0,
      shown: 1,
      secondsLeft,
      rounds: [{ number: 0, topic: "Geography", questions: [{ id: "gq1", position: 0, question: { type: "button", text: "Capital of Kenya?", options: ["Mombasa", "Nairobi"], answer: "Nairobi" } }] }],
    }) as unknown as HostGame;

  it("keeps the answer off the screen while teams can still answer", () => {
    expect(currentQuestion(game(12))?.answer).toBeNull();
    expect(currentQuestion(game(null))?.answer).toBeNull();
  });

  it("includes the answer once time is up", () => {
    expect(currentQuestion(game(0))?.answer).toBe("Nairobi");
  });

  it("sends a put-in-order question's right order, not a sentence, once time is up", () => {
    const ordered = (secondsLeft: number) =>
      ({
        phase: "question", currentRound: 0, shown: 1, secondsLeft,
        rounds: [{ number: 0, topic: "History", questions: [{ id: "gq2", position: 0, question: { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] } }] }],
      }) as unknown as HostGame;
    expect(currentQuestion(ordered(5))?.answerOrder).toBeNull();
    expect(currentQuestion(ordered(0))).toMatchObject({ answerOrder: ["Kenyatta", "Moi", "Kibaki"], answer: null });
  });
});

describe("fastestTeams", () => {
  const game = (overrides: Partial<HostGame> = {}) =>
    ({
      phase: "question",
      currentRound: 0,
      shown: 1,
      secondsLeft: 20,
      leaderboardShown: false,
      rounds: [{ number: 0, topic: "Geography", questions: [{ id: "q1", position: 0, question: { type: "button", text: "Capital?", options: ["A", "B"], answer: "A" } }] }],
      teams: ["a", "b", "c", "d"].map((id, index) => ({ id, name: `Team ${id}`, avatar: index, colour: index })),
      standings: [{ teamId: "a", name: "Team a", score: 4, timeMs: 0, rank: 1 }],
      answers: [
        { teamId: "a", questionId: "q1", answerMs: 5200 },
        { teamId: "b", questionId: "q1", answerMs: 1800 },
        { teamId: "c", questionId: "q1", answerMs: 3100 },
        { teamId: "d", questionId: "q1", answerMs: 9000 },
      ],
      ...overrides,
    }) as unknown as HostGame;

  it("lists the first three teams to lock in, fastest first, with their score so far", () => {
    expect(fastestTeams(game()).map(({ name, answerMs, score }) => [name, answerMs, score])).toEqual([
      ["Team b", 1800, 0],
      ["Team c", 3100, 0],
      ["Team a", 5200, 4],
    ]);
  });

  it("goes once time is up or the leaderboard is showing", () => {
    expect(fastestTeams(game({ secondsLeft: 0 }))).toEqual([]);
    expect(fastestTeams(game({ leaderboardShown: true }))).toEqual([]);
  });
});

describe("leaderboardRows", () => {
  it("shows the top teams with their avatars, movement and tie gaps", () => {
    const teams = Array.from({ length: 10 }, (_, index) => ({ id: `t${index}`, name: `Team ${index}`, avatar: index, colour: index % 8 }));
    const rows = leaderboardRows({
      teams,
      leaderboard: teams.map((team, index) => ({ teamId: team.id, name: team.name, score: 10 - index, timeMs: 0, rank: index + 1, move: index === 0 ? 2 : 0, behindMs: null })),
    } as unknown as HostGame);
    expect(rows).toHaveLength(LEADERBOARD_SIZE);
    expect(rows[0]).toEqual({ name: "Team 0", avatar: 0, colour: 0, rank: 1, score: 10, move: 2, behindMs: null });
  });
});

describe("optionCounts", () => {
  const game = (secondsLeft: number) =>
    ({
      phase: "question", currentRound: 0, shown: 1, secondsLeft,
      rounds: [{ number: 0, topic: "Geography", questions: [{ id: "q1", position: 0, question: { type: "button", text: "Capital?", options: ["Mombasa", "Nairobi"], answer: "Nairobi" } }] }],
      answers: [
        { teamId: "a", questionId: "q1", payload: { value: "Nairobi" } },
        { teamId: "b", questionId: "q1", payload: { value: "Nairobi" } },
        { teamId: "c", questionId: "q1", payload: { value: "Mombasa" } },
      ],
    }) as unknown as HostGame;

  it("stays hidden while teams can still answer", () => {
    expect(currentQuestion(game(10))?.optionCounts).toBeNull();
  });

  it("counts teams per option once time is up, marking the right one", () => {
    expect(currentQuestion(game(0))?.optionCounts).toEqual([
      { option: "Mombasa", count: 1, isCorrect: false },
      { option: "Nairobi", count: 2, isCorrect: true },
    ]);
  });
});
