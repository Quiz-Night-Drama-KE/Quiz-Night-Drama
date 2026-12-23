import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cuesForChange, type SoundSnapshot, useVenueSound } from "./useVenueSound";
import type { VenueView } from "../venueView/venue";
import type { VenueSoundEngine } from "./venueSound";

const baseView: VenueView = {
  gameId: "g",
  phase: "lobby",
  title: "Friday trivia",
  venue: "Taproom",
  pin: "482913",
  joinUrl: "https://example.com/join?pin=482913",
  joinAddress: "example.com/join",
  qrSvg: null,
  teams: [{ name: "Brainiacs", avatar: 0, colour: 0 }],
  maxTeams: null,
  playersPerTeam: null,
  round: null,
  question: null,
  secondsLeft: null,
  questionSeconds: 30,
  roundResults: null,
  reveal: null,
  revealed: [],
  rankings: null,
  openDisputes: 0,
  fastest: [],
  checkin: null,
  resultsShown: false,
};

const question = (text: string) =>
  ({ number: 1, type: "text", text, body: null, options: null, items: null, unit: null, imageUrl: null, hasCheckin: false, musicAsk: null, acceptsRange: false, answer: null, answerOrder: null, isBonus: false }) as VenueView["question"];

const questionView = (text = "Q1", secondsLeft = 30): VenueView => ({ ...baseView, phase: "question", question: question(text), secondsLeft });

function fakeEngine(unlocks = true) {
  const engine = {
    unlock: vi.fn(async () => unlocks),
    isRunning: vi.fn(() => unlocks),
    play: vi.fn(),
    startLobbyTune: vi.fn(),
    stopLobbyTune: vi.fn(),
    dispose: vi.fn(),
  } satisfies VenueSoundEngine;
  return engine;
}

const snap = (over: Partial<SoundSnapshot> = {}): SoundSnapshot => ({ gameId: "g", teamCount: 1, questionKey: null, isAnswerShown: false, revealPlace: null, ...over });

describe("cuesForChange", () => {
  it("is quiet on the first view and when the game changes", () => {
    expect(cuesForChange(null, snap({ questionKey: "1:Q" }))).toEqual([]);
    expect(cuesForChange(snap(), snap({ gameId: "other", teamCount: 5 }))).toEqual([]);
  });

  it("pops when the teams list grows, not when it shrinks", () => {
    expect(cuesForChange(snap(), snap({ teamCount: 2 }))).toEqual(["pop"]);
    expect(cuesForChange(snap({ teamCount: 2 }), snap())).toEqual([]);
  });

  it("cues a new question, its answer appearing, and a new podium place", () => {
    expect(cuesForChange(snap(), snap({ questionKey: "1:Q" }))).toEqual(["newQuestion"]);
    expect(cuesForChange(snap({ questionKey: "1:Q" }), snap({ questionKey: "1:Q" }))).toEqual([]);
    expect(cuesForChange(snap({ questionKey: "1:Q" }), snap({ questionKey: "1:Q", isAnswerShown: true }))).toEqual(["answer"]);
    expect(cuesForChange(snap(), snap({ revealPlace: 3 }))).toEqual(["reveal3"]);
    expect(cuesForChange(snap({ revealPlace: 3 }), snap({ revealPlace: 2 }))).toEqual(["reveal2"]);
    expect(cuesForChange(snap({ revealPlace: 3 }), snap({ revealPlace: 3 }))).toEqual([]);
    expect(cuesForChange(snap({ revealPlace: 1 }), snap())).toEqual([]);
  });
});

describe("useVenueSound", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  async function turnOn(view: VenueView, engine = fakeEngine()) {
    const hook = renderHook(({ view }) => useVenueSound(view, () => engine), { initialProps: { view } });
    await act(async () => {
      await hook.result.current.toggleSound();
    });
    return { hook, engine };
  }

  it("starts off and makes no sound until the toggle unlocks it", () => {
    const engine = fakeEngine();
    const hook = renderHook(({ view }) => useVenueSound(view, () => engine), { initialProps: { view: baseView } });
    hook.rerender({ view: { ...baseView, teams: [...baseView.teams, { name: "New", avatar: 1, colour: 1 }] } });
    expect(hook.result.current.isSoundOn).toBe(false);
    expect(engine.play).not.toHaveBeenCalled();
    expect(engine.startLobbyTune).not.toHaveBeenCalled();
  });

  it("stays off when the browser refuses to unlock, and remembers a successful choice", async () => {
    const blocked = await turnOn(baseView, fakeEngine(false));
    expect(blocked.hook.result.current.isSoundOn).toBe(false);
    const { hook } = await turnOn(baseView);
    expect(hook.result.current.isSoundOn).toBe(true);
    expect(localStorage.getItem("tn-venue-sound")).toBe("1");
    await act(async () => {
      await hook.result.current.toggleSound();
    });
    expect(hook.result.current.isSoundOn).toBe(false);
    expect(localStorage.getItem("tn-venue-sound")).toBe("0");
  });

  it("plays the lobby tune in the lobby, and stops it when the question starts", async () => {
    const { hook, engine } = await turnOn(baseView);
    expect(engine.startLobbyTune).toHaveBeenCalled();
    hook.rerender({ view: questionView() });
    expect(engine.stopLobbyTune).toHaveBeenCalled();
  });

  it("pops for a new team and cues a new question, its answer and reveal", async () => {
    const { hook, engine } = await turnOn(baseView);
    hook.rerender({ view: { ...baseView, teams: [...baseView.teams, { name: "New", avatar: 1, colour: 1 }] } });
    expect(engine.play).toHaveBeenLastCalledWith("pop");
    hook.rerender({ view: questionView("Q1", 30) });
    expect(engine.play).toHaveBeenLastCalledWith("newQuestion");
    hook.rerender({ view: { ...questionView("Q1", 30), question: { ...questionView("Q1", 30).question!, answer: "Nairobi" } } });
    expect(engine.play).toHaveBeenLastCalledWith("answer");
    hook.rerender({ view: { ...baseView, phase: "final", reveal: { place: 3, label: "2nd runner-up", teams: ["A"], score: 1 } } });
    expect(engine.play).toHaveBeenLastCalledWith("reveal3");
  });

  it("ticks in the last 5 seconds and sounds the sting at zero", async () => {
    const { hook, engine } = await turnOn(baseView);
    hook.rerender({ view: questionView("Q1", 6) });
    engine.play.mockClear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(engine.play).toHaveBeenCalledWith("tick");
    for (let second = 0; second < 4; second++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
    }
    expect(engine.play.mock.calls.filter(([cue]) => cue === "tick")).toHaveLength(5);
    expect(engine.play).not.toHaveBeenCalledWith("timesUp");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(engine.play).toHaveBeenLastCalledWith("timesUp");
  });

  it("stays quiet for a screen opened after time was already up", async () => {
    const { hook, engine } = await turnOn(baseView);
    hook.rerender({ view: questionView("Q1", 0) });
    expect(engine.play).not.toHaveBeenCalledWith("timesUp");
  });
});
