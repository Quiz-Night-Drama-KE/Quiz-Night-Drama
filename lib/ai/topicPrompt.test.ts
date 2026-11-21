import { describe, expect, it } from "vitest";
import { cleanTopic, topicPrompt, topicTagsSchema } from "./topicPrompt";

const q = (text: string, answer = "", year: string | null = null) => ({
  text,
  answer,
  year,
});

describe("topicPrompt", () => {
  it("numbers the questions with answers and years and offers existing topics for reuse", () => {
    const prompt = topicPrompt(
      [
        q("Who sang Unbwogable?", "Gidi Gidi Maji Maji", "2021"),
        q("Capital of Kenya?"),
      ],
      ["Kenyan Music"],
    );
    expect(prompt).toContain(
      "1. Who sang Unbwogable? | Answer: Gidi Gidi Maji Maji | Asked: 2021",
    );
    expect(prompt).toContain("2. Capital of Kenya? | Answer: (none)");
    expect(prompt).toContain("- Kenyan Music");
  });

  it("asks for out-of-date questions in the same request", () => {
    const prompt = topicPrompt([q("Q?")], [], new Date("2026-11-21T00:00:00Z"));
    expect(prompt).toContain("today is 2026-11-21");
    expect(prompt).toContain("rewrite_question");
  });

  it("says when there are no topics yet", () => {
    expect(topicPrompt([q("Q?")], [])).toContain("(none yet)");
  });

  it("parses topics and dated questions together", () => {
    const parsed = topicTagsSchema.parse({
      results: [{ n: 1, topic: "Pageants" }],
      dated: [
        {
          n: 1,
          reason: "Changes yearly.",
          rewrite_question: "Who won Miss Universe 2019?",
          rewrite_answer: "Zozibini Tunzi",
        },
      ],
    });
    expect(parsed.dated[0].rewrite_answer).toBe("Zozibini Tunzi");
    expect(topicTagsSchema.safeParse({ results: [] }).success).toBe(false);
  });
});

describe("cleanTopic", () => {
  it("tidies spacing and caps the length", () => {
    expect(cleanTopic("  Kenyan   Music ")).toBe("Kenyan Music");
    expect(cleanTopic("x".repeat(60))).toHaveLength(40);
  });
});
