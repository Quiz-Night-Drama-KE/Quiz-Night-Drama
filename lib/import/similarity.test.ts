import { describe, expect, it } from "vitest";
import { DUPLICATE_THRESHOLD, findDuplicate, questionSimilarity } from "./similarity";

describe("questionSimilarity", () => {
  it("is 1 for the same words whatever the case or punctuation", () => {
    expect(questionSimilarity("Capital of Kenya?", "capital of kenya")).toBe(1);
  });

  it("is 0 when either side has only filler words", () => {
    expect(questionSimilarity("What is it?", "Capital of Kenya?")).toBe(0);
  });

  it("tells different questions in other scripts apart", () => {
    expect(questionSimilarity("Столица России?", "Столица Франции?")).toBeLessThan(DUPLICATE_THRESHOLD);
    expect(questionSimilarity("首都はどこ", "一番高い山は")).toBe(0);
  });
});

describe("findDuplicate", () => {
  const existing = ["What is the tallest mountain in Africa?", "Which river flows through Cairo?"];

  it("finds a reworded question", () => {
    expect(findDuplicate("Which is Africa's tallest mountain?", existing)).toBe(existing[0]);
  });

  it("finds nothing in an empty list or for an unrelated question", () => {
    expect(findDuplicate("Anything", [])).toBeNull();
    expect(findDuplicate("Who wrote Weep Not, Child?", existing)).toBeNull();
  });
});
