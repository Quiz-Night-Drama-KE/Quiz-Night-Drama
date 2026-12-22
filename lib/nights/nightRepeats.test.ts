import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findNightRepeat, nightRepeatMessage, type NightQuestion } from "./nightRepeats";

const inNight: NightQuestion[] = [
  { id: "q1", text: "What is the capital of Kenya?", roundNumber: 1 },
  { id: "q2", text: "Who painted the Mona Lisa?", roundNumber: 2 },
  { id: "q3", text: "Which planet is closest to the sun?", roundNumber: null },
];

describe("findNightRepeat", () => {
  it("finds the same question, even worded slightly differently, in another round", () => {
    expect(findNightRepeat("What's the capital of Kenya", inNight)).toMatchObject({ id: "q1", roundNumber: 1 });
  });

  it("lets a new question through", () => {
    expect(findNightRepeat("How many legs does a spider have?", inNight)).toBeUndefined();
  });

  it("ignores the question being edited", () => {
    expect(findNightRepeat("Who painted the Mona Lisa?", inNight, "q2")).toBeUndefined();
  });
});

describe("nightRepeatMessage", () => {
  it("names the round, or the night when it's in no round", () => {
    expect(nightRepeatMessage(inNight[1])).toBe("Round 2 already asks this: “Who painted the Mona Lisa?”");
    expect(nightRepeatMessage(inNight[2])).toMatch(/^This night already asks this/);
  });
});
