import { describe, expect, it } from "vitest";
import { cleanTopic, topicPrompt } from "./topicPrompt";

describe("topicPrompt", () => {
  it("numbers the questions and offers existing topics for reuse", () => {
    const prompt = topicPrompt(["Who sang Unbwogable?", "Capital of Kenya?"], ["Kenyan Music"]);
    expect(prompt).toContain("1. Who sang Unbwogable?");
    expect(prompt).toContain("2. Capital of Kenya?");
    expect(prompt).toContain("- Kenyan Music");
  });

  it("says when there are no topics yet", () => {
    expect(topicPrompt(["Q?"], [])).toContain("(none yet)");
  });
});

describe("cleanTopic", () => {
  it("tidies spacing and caps the length", () => {
    expect(cleanTopic("  Kenyan   Music ")).toBe("Kenyan Music");
    expect(cleanTopic("x".repeat(60))).toHaveLength(40);
  });
});
