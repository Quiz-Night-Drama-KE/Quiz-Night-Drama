import { describe, expect, it } from "vitest";
import { QUESTION_CATEGORIES } from "@/lib/bank/categories";
import { cleanTopic, topicPrompt, topicTagsSchema } from "./topicPrompt";

const q = (text: string, answer = "", year: string | null = null) => ({
  text,
  answer,
  year,
});

describe("topicPrompt", () => {
  it("numbers the questions with answers and years, and offers only the fixed broad categories", () => {
    const prompt = topicPrompt([
      q("Who sang Unbwogable?", "Gidi Gidi Maji Maji", "2021"),
      q("Capital of Kenya?"),
    ]);
    expect(prompt).toContain(
      "1. Who sang Unbwogable? | Answer: Gidi Gidi Maji Maji | Asked: 2021",
    );
    expect(prompt).toContain("2. Capital of Kenya? | Answer: (none)");
    for (const category of QUESTION_CATEGORIES) expect(prompt).toContain(`  - ${category}`);
    expect(prompt).toContain("Kenyan history and Kenyan politics are both \"History & Politics\"");
  });

  it("asks for out-of-date questions in the same request", () => {
    const prompt = topicPrompt([q("Q?")], new Date("2026-11-21T00:00:00Z"));
    expect(prompt).toContain("today is 2026-11-21");
    expect(prompt).toContain("rewrite_question");
  });

  it("refuses a topic outside the categories, so AI can't invent narrow ones", () => {
    expect(topicTagsSchema.safeParse({ results: [{ n: 1, topic: "Kenyan Politics" }], dated: [] }).success).toBe(false);
  });

  it("parses topics and dated questions together", () => {
    const parsed = topicTagsSchema.parse({
      results: [{ n: 1, topic: "Entertainment" }],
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
