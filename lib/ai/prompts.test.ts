import { describe, expect, it } from "vitest";
import { checkPrompt, fieldPrompt, generatePrompt } from "./prompts";

const today = new Date(2026, 9, 19);

describe("prompts", () => {
  it("passes today's date, the topic, the count, notes and questions to avoid", () => {
    const prompt = generatePrompt({ topic: "Kenyan Music", count: 5, type: "mixed", notes: "focus on 2000s Genge", existing: ["Who sang Unbwogable?"], today });
    expect(prompt).toContain("Today is 19 October 2026");
    expect(prompt).toContain('exactly 5 questions for the round "Kenyan Music"');
    expect(prompt).toContain("focus on 2000s Genge");
    expect(prompt).toContain("- Who sang Unbwogable?");
    expect(prompt).toContain("variety of types");
  });

  it("asks for one type when the host chose one", () => {
    expect(generatePrompt({ topic: "Sports", count: 1, type: "range", notes: "", existing: [], today })).toContain('Every question is type "range".');
  });

  it("describes the editor task and the draft", () => {
    const prompt = fieldPrompt({ topic: "Geography", notes: "", type: "button", task: "wrong", draft: { question: "Capital of Kenya?", correct_answer: "Nairobi" }, existing: [], today });
    expect(prompt).toContain("3 plausible wrong options");
    expect(prompt).toContain('"correct_answer":"Nairobi"');
  });

  it("numbers questions for checking with their type-specific answers", () => {
    const prompt = checkPrompt(
      [
        { type: "button", text: "Capital?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" },
        { type: "range", text: "Counties?", value: 47, min: 45, max: 49 },
      ],
      today,
    );
    expect(prompt).toContain('"n":1');
    expect(prompt).toContain('"correct_number":47');
    expect(prompt).toContain("Prefer \"unsure\" to guessing");
  });
});

describe("range rules for AI", () => {
  it("uses Range only for estimates, never for counts or years", async () => {
    const { generatePrompt } = await import("./prompts");
    const prompt = generatePrompt({ topic: "Kenyan Music", count: 1, existing: [], type: "range", today: new Date("2026-11-22") } as never);
    expect(prompt).toMatch(/only for numbers nobody could know exactly/);
    expect(prompt).toMatch(/Never use range for a number with one exact answer: a count/);
    expect(prompt).not.toMatch(/1963 accepts 1961 to 1965/);
  });
});
