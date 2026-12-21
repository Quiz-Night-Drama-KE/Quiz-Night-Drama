import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { HostGame } from "../queries";
import { questionResults } from "./questionResults";

describe("questionResults", () => {
  it("gives each team its points, the answer and its place, including teams that didn't answer", () => {
    const game = {
      rounds: [{ number: 0, topic: "Geography", questions: [{ id: "q1", position: 0, multiplier: 1, question: { type: "button", text: "Capital?", options: ["Mombasa", "Nairobi"], answer: "Nairobi" } }] }],
      answers: [{ teamId: "a", questionId: "q1", payload: { value: "Nairobi" }, autoCorrect: true, override: null, maxPoints: 1 }],
      standings: [
        { teamId: "a", name: "Titans", score: 4, timeMs: 0, rank: 1 },
        { teamId: "b", name: "Eagles", score: 2, timeMs: 0, rank: 2 },
      ],
    } as unknown as HostGame;
    expect(questionResults(game, "q1")).toEqual({
      a: { questionId: "q1", answered: true, points: 1, maxPoints: 1, answer: "Nairobi", rank: 1, score: 4, teamCount: 2 },
      b: { questionId: "q1", answered: false, points: 0, maxPoints: 1, answer: "Nairobi", rank: 2, score: 2, teamCount: 2 },
    });
  });
});
