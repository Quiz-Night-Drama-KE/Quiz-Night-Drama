import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

import type { HostGame } from "./queries";
import { currentQuestion, isLocalHost } from "./venue";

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
