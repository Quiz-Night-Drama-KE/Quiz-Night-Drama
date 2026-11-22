import { describe, expect, it } from "vitest";
import { categoryFor } from "./categories";

describe("categoryFor", () => {
  it.each([
    ["Kenyan Music", "Entertainment"],
    ["Movies & TV", "Entertainment"],
    ["Kenyan History", "History & Politics"],
    ["Politics", "History & Politics"],
    ["Football", "Sports"],
    ["Capitals of Africa", "Geography"],
    ["Sheng & Swahili", "Language"],
    ["Wildlife", "Science & Tech"],
    ["science & tech", "Science & Tech"],
    ["General Knowledge", null],
    ["This Month in Kenya", null],
  ])("puts %s in %s", (topic, category) => {
    expect(categoryFor(topic)).toBe(category);
  });
});

describe("topicFilter", () => {
  it("finds a round's own topic and its broad category", async () => {
    const { topicFilter } = await import("./filters");
    expect(topicFilter("Kenyan Music")).toBe('topic.ilike."%Kenyan Music%",topic.eq."Entertainment"');
    expect(topicFilter("Food & Drink")).toBe('topic.ilike."%Food & Drink%"');
    expect(topicFilter("General Knowledge")).toBe('topic.ilike."%General Knowledge%"');
  });
});
