import { describe, expect, it } from "vitest";
import {
  freshnessByIndex,
  freshnessColumns,
  freshnessPrompt,
  freshnessSchema,
  readTimelessRewrite,
} from "./freshness";

describe("freshnessPrompt", () => {
  it("lists the questions with answers and the year asked, and asks only for dated ones", () => {
    const prompt = freshnessPrompt(
      [
        {
          text: "Who is the current Miss Universe?",
          answer: "Zozibini Tunzi",
          year: "2019",
        },
      ],
      new Date("2026-11-21T00:00:00Z"),
    );
    expect(prompt).toContain(
      "1. Who is the current Miss Universe? | Answer: Zozibini Tunzi | Asked: 2019",
    );
    expect(prompt).toContain('empty "dated" list');
  });
});

describe("freshnessSchema", () => {
  it("accepts an empty list and rejects missing fields", () => {
    expect(freshnessSchema.parse({ dated: [] }).dated).toEqual([]);
    expect(
      freshnessSchema.safeParse({ dated: [{ n: 1, reason: "x" }] }).success,
    ).toBe(false);
  });
});

describe("freshnessByIndex", () => {
  it("marks listed questions time-sensitive with a reason and rewrite; the rest are timeless", () => {
    const results = freshnessByIndex(3, [
      {
        n: 2,
        reason: "  Miss Universe changes   every year. ",
        rewrite_question: "Who won Miss Universe 2019?",
        rewrite_answer: "Zozibini Tunzi",
      },
      { n: 3, reason: "", rewrite_question: "", rewrite_answer: "" },
      {
        n: 9,
        reason: "out of range",
        rewrite_question: "",
        rewrite_answer: "",
      },
      { n: 0, reason: "zero", rewrite_question: "", rewrite_answer: "" },
    ]);
    expect(results[0]).toEqual({
      isTimeSensitive: false,
      reason: null,
      rewrite: null,
    });
    expect(results[1]).toEqual({
      isTimeSensitive: true,
      reason: "Miss Universe changes every year.",
      rewrite: {
        question: "Who won Miss Universe 2019?",
        answer: "Zozibini Tunzi",
      },
    });
    expect(results[2]).toMatchObject({
      isTimeSensitive: true,
      reason: "The answer may have changed since this was written.",
      rewrite: null,
    });
    expect(results).toHaveLength(3);
  });

  it("maps to database columns", () => {
    expect(
      freshnessColumns(
        { isTimeSensitive: false, reason: null, rewrite: null },
        "T",
      ),
    ).toEqual({
      freshness_checked_at: "T",
      is_time_sensitive: false,
      freshness_reason: null,
      timeless_rewrite: null,
    });
  });
});

describe("readTimelessRewrite", () => {
  it("reads a stored rewrite and rejects anything else", () => {
    expect(readTimelessRewrite({ question: "Q?", answer: "" })).toEqual({
      question: "Q?",
      answer: "",
    });
    expect(readTimelessRewrite({ question: "", answer: "A" })).toBeNull();
    expect(readTimelessRewrite(null)).toBeNull();
  });
});

describe("freshnessGroups", () => {
  it("splits into groups of at least 8, and never more than 8 groups", async () => {
    const { freshnessGroups } = await import("./freshness");
    const fifty = Array.from({ length: 50 }, (_, index) => index);
    expect(freshnessGroups(fifty).map((group) => group.length)).toEqual([8, 8, 8, 8, 8, 8, 2]);
    expect(freshnessGroups(Array.from({ length: 150 }, (_, index) => index))).toHaveLength(8);
    expect(freshnessGroups([1, 2, 3])).toEqual([[1, 2, 3]]);
  });
});
