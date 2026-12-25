import { describe, expect, it } from "vitest";
import { gradeAnswer } from "./grade";
import { editDistance, normalizeAnswer, normalizeText, parseNumber } from "./normalize";
import { findQuestionProblem } from "./validate";

describe("normalizeText", () => {
  it("ignores case, Latin accents, punctuation and extra spaces", () => {
    expect(normalizeText("  Crème   BRÛLÉE!! ")).toBe("creme brulee");
  });

  it("keeps other scripts, so their answers can be told apart", () => {
    expect(normalizeText("Москва!")).toBe("москва");
    expect(normalizeText("東京")).toBe("東京");
    expect(normalizeText("مكة")).toBe("مكة");
    expect(normalizeText("नमस्ते")).toBe("नमस्ते");
    expect(normalizeText("🎸 🥁")).toBe("🎸 🥁");
  });

  it("turns nothing, null or only punctuation into an empty string", () => {
    for (const value of [null, undefined, "", "  ", "?!—"]) expect(normalizeText(value)).toBe("");
  });
});

describe("normalizeAnswer", () => {
  it("drops one leading article, but not a word that only starts like one", () => {
    expect(normalizeAnswer("The Beatles")).toBe("beatles");
    expect(normalizeAnswer("An Apple")).toBe("apple");
    expect(normalizeAnswer("Theatre")).toBe("theatre");
    expect(normalizeAnswer("The")).toBe("the");
  });
});

describe("answers in other scripts", () => {
  const typed = { type: "typeanswer", text: "Capital of Russia?", answer: "Москва", alts: [] } as const;

  it("marks the right spelling right and a different word wrong", () => {
    expect(gradeAnswer("москва", { ...typed, alts: [] }).ok).toBe(true);
    expect(gradeAnswer("Казань", { ...typed, alts: [] }).ok).toBe(false);
    expect(gradeAnswer("Moscow", { ...typed, alts: [] }).ok).toBe(false);
  });

  it("lets a question use four different non-Latin or emoji options", () => {
    for (const options of [["東京", "大阪", "京都", "奈良"], ["🎸", "🥁", "🎹", "🎺"]]) {
      expect(findQuestionProblem({ type: "button", text: "?", options, answer: options[0] })).toBe("");
    }
  });
});

describe("parseNumber", () => {
  it("reads separators, negatives, decimals and number words", () => {
    expect(parseNumber("1,234,567")).toBe(1234567);
    expect(parseNumber("-4.5 degrees")).toBe(-4.5);
    expect(parseNumber("three counties")).toBe(3);
    expect(parseNumber(0)).toBe(0);
  });

  it("returns null when there's no usable number", () => {
    for (const value of [NaN, Infinity, "", null, undefined, "many"]) expect(parseNumber(value)).toBeNull();
  });
});

describe("editDistance", () => {
  it("counts single-character edits, including from empty", () => {
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("abc", "")).toBe(3);
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("same", "same")).toBe(0);
  });
});
