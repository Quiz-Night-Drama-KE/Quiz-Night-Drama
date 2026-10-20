import { describe, expect, it } from "vitest";
import { matchesDifficulty, wordsFilter } from "./filters";

describe("wordsFilter", () => {
  it("searches the question text and every answer field", () => {
    expect(wordsFilter("Nairobi")).toBe(
      'text.ilike."%Nairobi%",answer->>value.ilike."%Nairobi%",answer->>answers.ilike."%Nairobi%",answer->>items.ilike."%Nairobi%",answer->>alts.ilike."%Nairobi%"',
    );
  });

  it("keeps commas, quotes and wildcards from breaking the filter", () => {
    const filter = wordsFilter('50% "off", (now)');
    // Inside quotes PostgREST reads \\ as one backslash, so the LIKE pattern gets \% (a literal %).
    expect(filter.startsWith(String.raw`text.ilike."%50\\% \"off\", (now)%"`)).toBe(true);
  });
});

describe("matchesDifficulty", () => {
  it("matches measured levels, and unmeasured questions only when asked", () => {
    expect(matchesDifficulty(undefined, 0, 0)).toBe(true);
    expect(matchesDifficulty("easy", 10, 8)).toBe(true);
    expect(matchesDifficulty("hard", 10, 8)).toBe(false);
    expect(matchesDifficulty("unmeasured", 2, 1)).toBe(true);
  });
});
