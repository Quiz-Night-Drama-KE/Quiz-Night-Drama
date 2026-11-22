import { describe, expect, it } from "vitest";
import { draftFromQuestion, emptyDraft, questionFromDraft } from "./draft";
import type { Question } from "./types";

describe("questionFromDraft", () => {
  it("builds a Button question with the correct answer among the options", () => {
    const draft = { ...emptyDraft("button"), text: " Capital? ", correct: "Nairobi", wrong: ["Mombasa", "Kisumu", "Nakuru"] as [string, string, string] };
    expect(questionFromDraft(draft)).toEqual({
      question: { type: "button", text: "Capital?", answer: "Nairobi", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"] },
    });
  });

  it("asks for each missing Button part in order", () => {
    expect(questionFromDraft(emptyDraft("button"))).toEqual({ problem: "Write the question." });
    expect(questionFromDraft({ ...emptyDraft("button"), text: "?" })).toEqual({ problem: "Add the correct answer." });
    expect(questionFromDraft({ ...emptyDraft("button"), text: "?", correct: "A", wrong: ["B", "", "D"] })).toEqual({
      problem: "Add all three wrong answers.",
    });
  });

  it("builds Checkbox answers from the options marked correct", () => {
    const draft = {
      ...emptyDraft("checkbox"),
      text: "Lakes?",
      checkboxOptions: [
        { text: "Victoria", isCorrect: true },
        { text: "Tana", isCorrect: false },
        { text: "Turkana", isCorrect: true },
        { text: "Athi", isCorrect: false },
      ],
    };
    expect(questionFromDraft(draft)).toEqual({
      question: { type: "checkbox", text: "Lakes?", options: ["Victoria", "Tana", "Turkana", "Athi"], answers: ["Victoria", "Turkana"] },
    });
  });

  it("drops empty Reorder items", () => {
    const draft = { ...emptyDraft("reorder"), text: "Oldest first", items: ["Kenyatta", "Moi", "", ""] as [string, string, string, string] };
    expect(questionFromDraft(draft)).toEqual({ question: { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi"] } });
  });

  it("accepts only the exact number when no range is given, and needs both ends of a range", () => {
    expect(questionFromDraft({ ...emptyDraft("range"), text: "Independence?", value: "1963" })).toEqual({
      question: { type: "range", text: "Independence?", value: 1963, min: 1963, max: 1963 },
    });
    expect(questionFromDraft({ ...emptyDraft("range"), text: "Independence?", value: "1963", min: "1960" })).toEqual({
      problem: "Give both ends of the range, or leave both blank to accept only the exact number.",
    });
    expect(questionFromDraft({ ...emptyDraft("range"), text: "Height?", value: "5,199", min: "5000", max: "5400", unit: "m" })).toEqual({
      question: { type: "range", text: "Height?", value: 5199, min: 5000, max: 5400, unit: "m" },
    });
  });

  it("explains bad Range numbers", () => {
    expect(questionFromDraft({ ...emptyDraft("range"), text: "?" })).toEqual({ problem: "Add the correct number." });
    expect(questionFromDraft({ ...emptyDraft("range"), text: "?", value: "tall" })).toEqual({ problem: "Use numbers for the answer and the range." });
    expect(questionFromDraft({ ...emptyDraft("range"), text: "?", value: "50", min: "60", max: "40" })).toEqual({ problem: "The range starts above where it ends." });
  });

  it("keeps only filled-in accepted answers", () => {
    const draft = { ...emptyDraft("typeanswer"), text: "Duo?", correct: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi", " "] };
    expect(questionFromDraft(draft)).toEqual({
      question: { type: "typeanswer", text: "Duo?", answer: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi"] },
    });
  });

  it("uses validation rules for the rest", () => {
    expect(questionFromDraft({ ...emptyDraft("typeanswer"), text: "?" })).toEqual({ problem: "Add the answer." });
    expect(questionFromDraft({ ...emptyDraft("info"), text: "" })).toEqual({ problem: "Add a title." });
  });
});

describe("draftFromQuestion", () => {
  const questions: Question[] = [
    { type: "button", text: "Capital?", options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], answer: "Nairobi" },
    { type: "checkbox", text: "Lakes?", options: ["Victoria", "Tana", "Turkana", "Athi"], answers: ["Victoria", "Turkana"] },
    { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] },
    { type: "range", text: "Height?", value: 5199, min: 5000, max: 5400, unit: "m" },
    { type: "typeanswer", text: "Duo?", answer: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi"] },
    { type: "info", text: "Happy hour", body: "2-for-1" },
    { type: "info", text: "How's it going?", body: "", checkin: { on: true, options: ["Loving it", "Too hard"] } },
    { type: "info", text: "Sponsor", body: "", image: "00000000-0000-4000-8000-000000000001/3f2b6f8e-1d2c-4b5a-9e8f-7a6b5c4d3e2f.jpg" },
  ];

  it.each(questions.map((question) => [question.type, question] as const))("reopens a %s question unchanged", (_type, question) => {
    const result = questionFromDraft(draftFromQuestion(question));
    expect("question" in result).toBe(true);
    if (!("question" in result)) return;
    if (question.type === "button" && result.question.type === "button") {
      // The editor lists the correct answer first; saving shuffles again.
      expect(result.question.answer).toBe(question.answer);
      const byText = (a: string, b: string) => a.localeCompare(b);
      expect([...result.question.options].sort(byText)).toEqual([...question.options].sort(byText));
    } else {
      expect(result.question).toEqual(question);
    }
  });
});
