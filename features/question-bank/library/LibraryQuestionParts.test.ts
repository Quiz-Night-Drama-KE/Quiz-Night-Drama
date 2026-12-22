import { describe, expect, it } from "vitest";
import { askedSummary } from "./LibraryQuestionParts";

describe("askedSummary", () => {
  it.each([
    [0, null, "Not asked yet"],
    [1, 100, "Asked once, 100% right"],
    [3, 62, "Asked 3 times, 62% right"],
    [2, null, "Asked 2 times"],
  ])("%i asked, %s%% right reads “%s”", (timesPlayed, percentCorrect, expected) => {
    expect(askedSummary({ timesPlayed, percentCorrect })).toBe(expected);
  });
});
