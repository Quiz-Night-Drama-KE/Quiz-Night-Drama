import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

import type { HostGame } from "../queries";
import { currentQuestion, fastestTeams, isLocalHost, revealedPlace } from "./venue";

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

  it("keeps the answer back when time is up, until the host reveals it", () => {
    expect(currentQuestion(game(0))?.answer).toBeNull();
    expect(currentQuestion({ ...game(0), leaderboardShown: true, answers: [] } as unknown as HostGame)?.answer).toBe("Nairobi");
  });

  it("includes the answer, and how teams answered, when the host shows it early because every team answered", () => {
    const closedEarly = { ...game(12), leaderboardShown: true, answers: [] } as unknown as HostGame;
    expect(currentQuestion(closedEarly)?.answer).toBe("Nairobi");
    expect(currentQuestion(closedEarly)?.optionCounts).not.toBeNull();
  });

  it("sends a put-in-order question's right order, not a sentence, once the host reveals it", () => {
    const ordered = (secondsLeft: number) =>
      ({
        phase: "question", currentRound: 0, shown: 1, secondsLeft, leaderboardShown: secondsLeft === 0,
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
      teams: ["a", "b", "c", "d", "e"].map((id, index) => ({ id, name: `Team ${id}`, avatar: index, colour: index })),
      standings: [{ teamId: "a", name: "Team a", score: 4, timeMs: 0, rank: 1 }],
      answers: [
        { teamId: "a", questionId: "q1", answerMs: 5200 },
        { teamId: "b", questionId: "q1", answerMs: 1800 },
        { teamId: "c", questionId: "q1", answerMs: 3100 },
        { teamId: "d", questionId: "q1", answerMs: 9000 },
        { teamId: "e", questionId: "q1", answerMs: 12000 },
      ],
      ...overrides,
    }) as unknown as HostGame;

  it("lists the first four teams to lock in, fastest first, with no time or score", () => {
    const teams = fastestTeams(game());
    expect(teams.map((team) => team.name)).toEqual(["Team b", "Team c", "Team a", "Team d"]);
    expect(Object.keys(teams[0]).sort()).toEqual(["avatar", "colour", "name"]);
  });

  it("goes once time is up or the answer is showing", () => {
    expect(fastestTeams(game({ secondsLeft: 0 }))).toEqual([]);
    expect(fastestTeams(game({ leaderboardShown: true }))).toEqual([]);
  });
});


describe("optionCounts", () => {
  const game = (secondsLeft: number) =>
    ({
      phase: "question", currentRound: 0, shown: 1, secondsLeft, leaderboardShown: secondsLeft === 0,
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

  it("counts teams per option once the answer is revealed, marking the right one", () => {
    expect(currentQuestion(game(0))?.optionCounts).toEqual([
      { option: "Mombasa", count: 1, isCorrect: false },
      { option: "Nairobi", count: 2, isCorrect: true },
    ]);
  });
});

describe("revealedPlace", () => {
  const ended = {
    phase: "closed",
    revealStep: 1,
    standings: [
      { teamId: "a", name: "Brainiacs", score: 5, timeMs: 0, rank: 1 },
      { teamId: "b", name: "Cheetahs", score: 3, timeMs: 0, rank: 2 },
    ],
  } as unknown as HostGame;

  it("keeps the winner on screen after revealing them ends the quiz", () => {
    expect(revealedPlace(ended, 0)).toMatchObject({ place: 1, teams: ["Brainiacs"] });
  });

  it("shows nothing for a night that ended without a reveal", () => {
    expect(revealedPlace({ ...ended, revealStep: null }, 0)).toBeNull();
  });
});
