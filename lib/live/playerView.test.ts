import { describe, expect, it } from "vitest";
import { buildPlayerView } from "./playerView";

const base = {
  game: { id: "g", phase: "question", currentRound: 1, shown: 2, markedRounds: 1, title: "Friday trivia", venue: "Kilimani Taproom" },
  team: { id: "t", name: "Brainiacs" },
  rounds: [
    { number: 0, topic: "Geography", questionCount: 2 },
    { number: 1, topic: "Music", questionCount: 1 },
  ],
  questions: [
    { id: "q1", round: 0, position: 0, type: "typeanswer", text: "Capital?", body: null, options: null, items: null, unit: null, answer: { value: "Nairobi", alts: [] } },
    { id: "q2", round: 0, position: 1, type: "button", text: "Longest river?", body: null, options: ["Tana", "Nile", "Athi", "Congo"], items: null, unit: null, answer: { value: "Tana" } },
    { id: "s1", round: 1, position: 0, type: "info", text: "Happy hour", body: "2-for-1", options: null, items: null, unit: null, answer: null },
    { id: "q3", round: 1, position: 1, type: "reorder", text: "Oldest first", body: null, options: null, items: ["Moi", "Kenyatta"], unit: null, answer: null },
  ],
  answers: [
    { questionId: "q1", payload: { value: "Nairobi" }, correct: true },
    { questionId: "q2", payload: { value: "Nile" }, correct: false },
    { questionId: "q3", payload: { value: ["Kenyatta", "Moi"] }, correct: null },
  ],
  disputes: [{ questionId: "q2", status: "open", reply: "" }],
};

describe("buildPlayerView", () => {
  it("tells the phone what a music question asks for, without any clip", () => {
    const music = { id: "m1", round: 1, position: 2, type: "music", text: "Name the song", body: null, options: null, items: null, unit: null, musicAsk: "both", answer: null };
    const view = buildPlayerView({ ...base, game: { ...base.game, shown: 3 }, questions: [...base.questions, music] })!;
    const current = view.current.find((question) => question.id === "m1")!;
    expect(current).toMatchObject({ type: "music", musicAsk: "both", number: 2 });
    expect(JSON.stringify(current)).not.toMatch(/videoId|youtube/i);
  });

  it("shows the open round's questions with the team's saved answers", () => {
    const view = buildPlayerView(base)!;
    expect(view.round).toEqual({ number: 1, topic: "Music", questionCount: 1 });
    expect(view.leaderboardShown).toBe(false);
    expect(view.current[0]).toMatchObject({ imageUrl: null, checkinOptions: null });
    expect(view.current.map((question) => [question.id, question.number, question.myAnswer])).toEqual([
      ["s1", null, null],
      ["q3", 1, ["Kenyatta", "Moi"]],
    ]);
  });

  it("accepts older player payloads without round question totals", () => {
    const oldPayload = {
      ...base,
      rounds: base.rounds.map(({ number, topic }) => ({ number, topic })),
    };
    expect(buildPlayerView(oldPayload)!.round).toEqual({ number: 1, topic: "Music", questionCount: 0 });
  });

  it("reports when a question is closed even if this team has no result", () => {
    const view = buildPlayerView({
      ...base,
      game: { ...base.game, leaderboardShown: true },
      result: null,
    })!;
    expect(view.leaderboardShown).toBe(true);
    expect(view.result).toBeNull();
  });

  it("shows marked rounds with marks, correct answers and flags, and totals the score", () => {
    const view = buildPlayerView(base)!;
    expect(view.score).toBe(1);
    expect(view.marked).toEqual([
      {
        number: 0,
        topic: "Geography",
        score: 1,
        total: 2,
        questions: [
          { id: "q1", number: 1, text: "Capital?", myAnswer: "Nairobi", isCorrect: true, points: 1, maxPoints: 1, correctAnswer: "Nairobi", dispute: null },
          { id: "q2", number: 2, text: "Longest river?", myAnswer: "Nile", isCorrect: false, points: 0, maxPoints: 1, correctAnswer: "Tana", dispute: { status: "open", reply: "" } },
        ],
      },
    ]);
  });

  it("includes the bonus multiplier in marked question totals", () => {
    const view = buildPlayerView({
      ...base,
      game: { ...base.game, markedRounds: 2 },
      questions: base.questions.map((question) => question.id === "q3" ? { ...question, multiplier: 2 } : question),
      answers: base.answers.map((answer) =>
        answer.questionId === "q3" ? { ...answer, correct: true, points: 2 } : answer,
      ),
    })!;
    const bonus = view.marked.find((round) => round.topic === "Music")?.questions[0];
    expect(bonus).toMatchObject({ points: 2, maxPoints: 2 });
    expect(view.marked.find((round) => round.topic === "Music")?.total).toBe(2);
  });

  it("scores a music question naming song and artist out of 2, counting half-right answers", () => {
    const music = { id: "m1", round: 0, position: 2, type: "music", text: "Name the song and the artist", body: null, options: null, items: null, unit: null, answer: { clip: { videoId: "dQw4w9WgXcQ", start: 0, duration: 8 }, song: { answer: "Unbwogable", alts: [] }, artist: { answer: "Gidi Gidi Maji Maji", alts: [] } } };
    const view = buildPlayerView({
      ...base,
      questions: [...base.questions, music],
      answers: [...base.answers, { questionId: "m1", payload: { value: ["Unbwogable", ""] }, correct: false, points: 1 }],
    })!;
    const round = view.marked.find((entry) => entry.topic === "Geography")!;
    expect(round.questions.find((question) => question.id === "m1")).toMatchObject({ myAnswer: "Unbwogable", points: 1, maxPoints: 2, isCorrect: false });
    expect(round).toMatchObject({ score: 2, total: 4 });
  });

  it("shows no open questions outside a round", () => {
    expect(buildPlayerView({ ...base, game: { ...base.game, phase: "marking" } })!.current).toEqual([]);
  });

  it("rejects data that doesn't match", () => {
    expect(buildPlayerView(null)).toBeNull();
    expect(buildPlayerView({ ...base, game: { ...base.game, phase: "dancing" } })).toBeNull();
  });
});
