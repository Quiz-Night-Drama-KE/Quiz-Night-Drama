import { describe, expect, it } from "vitest";
import { isMixedTopic, matchesDifficulty, matchesNight, NO_VENUE, wordsFilter } from "./filters";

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

describe("isMixedTopic", () => {
  it("treats general knowledge style rounds as mixed, and named topics as specific", () => {
    for (const topic of ["General Knowledge", "general knowledge", "Mixed bag", "Potluck", "GK"]) expect(isMixedTopic(topic)).toBe(true);
    for (const topic of ["History", "Kenyan Music", "Football"]) expect(isMixedTopic(topic)).toBe(false);
  });
});

describe("matchesNight", () => {
  const night = { venue: "The Arc", night_date: "2026-03-14" };
  it("filters by venue (case-insensitive), including quizzes with no venue", () => {
    expect(matchesNight({ venue: "the arc" }, night)).toBe(true);
    expect(matchesNight({ venue: "Urban Eatery" }, night)).toBe(false);
    expect(matchesNight({ venue: NO_VENUE }, { venue: null, night_date: "2020-01-01" })).toBe(true);
    expect(matchesNight({ venue: NO_VENUE }, night)).toBe(false);
  });

  it("filters by an inclusive date range", () => {
    expect(matchesNight({ from: "2026-03-14", to: "2026-03-14" }, night)).toBe(true);
    expect(matchesNight({ from: "2026-03-15" }, night)).toBe(false);
    expect(matchesNight({ to: "2026-03-13" }, night)).toBe(false);
  });
});
