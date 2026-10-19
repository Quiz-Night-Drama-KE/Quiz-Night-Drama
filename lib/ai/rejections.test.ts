import { describe, expect, it } from "vitest";
import { commonReasons, feedbackSection } from "./rejections";

describe("rejection feedback", () => {
  it("counts the most common reasons, ignoring unknown ones", () => {
    expect(commonReasons([{ reasons: ["too_hard", "unclear"] }, { reasons: ["too_hard"] }, { reasons: ["nonsense"] }])).toEqual([
      { label: "Too hard", count: 2 },
      { label: "Question unclear", count: 1 },
    ]);
  });

  it("writes nothing until there's feedback", () => {
    expect(feedbackSection([], [])).toBe("");
  });

  it("lists rejected questions with their reasons and notes", () => {
    const section = feedbackSection(
      [{ question: "Who won the 1972 by-election in Kitui?", answer: "Someone", reasons: ["too_hard", "not_interesting"], note: "nobody here knows 1970s politics" }],
      [{ label: "Too hard", count: 4 }],
    );
    expect(section).toContain("Their most common reasons overall: Too hard (4).");
    expect(section).toContain('- "Who won the 1972 by-election in Kitui?" (answer: Someone): Too hard, Not interesting. Host\'s note: nobody here knows 1970s politics');
  });
});
