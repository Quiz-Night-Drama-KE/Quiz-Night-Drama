import { describe, expect, it } from "vitest";
import { readAiReview, toAiReviewQuestion, withAiFix, withAllAiFixes } from "./aiReview";

describe("readAiReview", () => {
  const questions = [
    { type: "typeanswer" as const, text: "Who wrote Weep Not, Child?", answer: "Ngugi wa Thiong'o", options: [] },
    { type: "typeanswer" as const, text: "Capitol of Kenya?", answer: "Nairobi", options: [] },
  ];

  it("keeps real fixes, drops empty notes and no-op fixes", () => {
    const results = readAiReview(questions, {
      results: [
        { n: 1, findings: [] },
        {
          n: 2,
          findings: [
            { kind: "spelling", note: "“Capitol” should be “Capital”.", fixed_question: "Capital of Kenya?", fixed_answer: "Nairobi" },
            { kind: "ambiguous", note: "  ", fixed_question: "", fixed_answer: "" },
          ],
        },
      ],
    });
    expect(results).toEqual([{ findings: [] }, { findings: [{ kind: "spelling", note: "“Capitol” should be “Capital”.", fix: { text: "Capital of Kenya?" } }] }]);
  });

  it("returns null for a question AI skipped", () => {
    expect(readAiReview(questions, { results: [{ n: 2, findings: [] }] })).toEqual([null, { findings: [] }]);
  });
});

describe("withAiFix", () => {
  const button = { type: "button" as const, text: "Capital of Kenya?", options: ["Mombasa", "Nairobi"], answer: "Mombasa" };

  it("picks the matching option for a button question", () => {
    expect(withAiFix(button, { answer: "nairobi" })).toMatchObject({ answer: "Nairobi" });
  });

  it("adds the correct choice when no option is right any more, keeping the old answer as a distractor", () => {
    const fixed = withAiFix(button, { answer: "Kisumu" });
    expect(fixed?.answer).toBe("Kisumu");
    expect(fixed?.options).toContain("Kisumu");
    expect(fixed?.options).toContain(button.answer);
    expect(fixed?.options).toHaveLength(button.options!.length);
  });

  it("applies every fix and says whether the answer was filled or updated", () => {
    const dated = withAllAiFixes(button, [{ kind: "spelling", note: "x", fix: { text: "Capital of Kenya?" } }, { kind: "dated", note: "x", fix: { answer: "Kisumu" } }]);
    expect(dated.draft).toMatchObject({ text: "Capital of Kenya?", answer: "Kisumu" });
    expect(dated.change).toBe("update");
    expect(withAllAiFixes(button, [{ kind: "ambiguous", note: "x" }])).toEqual({ draft: button, change: null });
  });

  it("rewords the question and keeps a range's width", () => {
    expect(withAiFix(button, { text: "What is the capital of Kenya?" })).toMatchObject({ text: "What is the capital of Kenya?", answer: "Mombasa" });
    expect(withAiFix({ type: "range", text: "Year of independence?", value: 1960, min: 1958, max: 1962 }, { answer: "1963" })).toMatchObject({ value: 1963, min: 1961, max: 1965 });
  });
});

describe("toAiReviewQuestion", () => {
  it("skips info slides and rows without text", () => {
    expect(toAiReviewQuestion({ type: "info", text: "Round 2" })).toBeNull();
    expect(toAiReviewQuestion({ type: "typeanswer", text: "" })).toBeNull();
  });

  it("describes checkbox answers in one line", () => {
    expect(toAiReviewQuestion({ type: "checkbox", text: "Which are lakes?", options: ["Victoria", "Kilimanjaro", "Turkana"], answers: ["Victoria", "Turkana"] })).toEqual({
      type: "checkbox",
      text: "Which are lakes?",
      answer: "Victoria + Turkana",
      options: ["Victoria", "Kilimanjaro", "Turkana"],
    });
  });
});
