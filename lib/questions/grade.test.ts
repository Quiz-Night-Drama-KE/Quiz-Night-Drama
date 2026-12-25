import { describe, expect, it } from "vitest";
import { gradeAnswer } from "./grade";
import type { Question } from "./types";

const button: Question = { type: "button", text: "Capital of Kenya?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" };
const checkbox: Question = { type: "checkbox", text: "Which are lakes?", options: ["Victoria", "Turkana", "Tana", "Athi"], answers: ["Victoria", "Turkana"] };
const reorder: Question = { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] };
const range: Question = { type: "range", text: "Height of Mt Kenya (m)?", value: 5199, min: 5000, max: 5400, unit: "m" };
const typed: Question = { type: "typeanswer", text: "Duo behind Unbwogable?", answer: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi"] };
const shortTyped: Question = { type: "typeanswer", text: "Kenya's currency?", answer: "Shilling", alts: [] };

describe("gradeAnswer", () => {
  it("doesn't score info slides", () => {
    expect(gradeAnswer("anything", { type: "info", text: "Happy hour", body: "" })).toEqual({ ok: null });
  });

  it("marks a button answer right only when it is the answer", () => {
    expect(gradeAnswer("Nairobi", button).ok).toBe(true);
    expect(gradeAnswer("Mombasa", button).ok).toBe(false);
    expect(gradeAnswer("", button).ok).toBe(false);
    expect(gradeAnswer(undefined, button).ok).toBe(false);
  });

  it("marks checkbox answers all-or-nothing, in any order", () => {
    expect(gradeAnswer(["Turkana", "Victoria"], checkbox).ok).toBe(true);
    expect(gradeAnswer(["Victoria"], checkbox).ok).toBe(false);
    expect(gradeAnswer(["Victoria", "Turkana", "Tana"], checkbox).ok).toBe(false);
    expect(gradeAnswer("Victoria", checkbox).ok).toBe(false);
  });

  it("marks reorder answers right only in the exact order", () => {
    expect(gradeAnswer(["Kenyatta", "Moi", "Kibaki"], reorder).ok).toBe(true);
    expect(gradeAnswer(["Moi", "Kenyatta", "Kibaki"], reorder).ok).toBe(false);
    expect(gradeAnswer(["Kenyatta", "Moi"], reorder).ok).toBe(false);
  });

  it("accepts any number inside the range, including the edges", () => {
    expect(gradeAnswer("5199", range).ok).toBe(true);
    expect(gradeAnswer("5,000", range).ok).toBe(true);
    expect(gradeAnswer(5400, range).ok).toBe(true);
    expect(gradeAnswer("5401", range).ok).toBe(false);
    expect(gradeAnswer("tall", range).ok).toBe(false);
  });

  it("reads the number out of words around it: units, 'about', or a number word", () => {
    expect(gradeAnswer("5,199 metres", range).ok).toBe(true);
    expect(gradeAnswer("about 5200", range).ok).toBe(true);
    const counties = { ...range, value: 3, min: 3, max: 3, unit: "counties" };
    expect(gradeAnswer("3 counties", counties).ok).toBe(true);
    expect(gradeAnswer("three counties", counties).ok).toBe(true);
    expect(gradeAnswer("4 counties", counties).ok).toBe(false);
  });

  it("ignores capitals, accents, punctuation and a leading 'the'", () => {
    expect(gradeAnswer("gidi gidi maji maji!", typed)).toEqual({ ok: true });
    expect(gradeAnswer("  GIDI   GIDI  ", typed)).toEqual({ ok: true });
    expect(gradeAnswer("The Shilling", shortTyped)).toEqual({ ok: true });
    expect(gradeAnswer("shíllíng", shortTyped)).toEqual({ ok: true });
  });

  it("is strict about spelling: a typo is wrong, however small", () => {
    expect(gradeAnswer("Shiling", shortTyped).ok).toBe(false);
    expect(gradeAnswer("Gidy Gidy Maji Maji", typed).ok).toBe(false);
    expect(gradeAnswer("Gidi Gidi", typed)).toEqual({ ok: true });
  });

  it("allows no typos in short answers either", () => {
    const tiny: Question = { type: "typeanswer", text: "?", answer: "Moi", alts: [] };
    expect(gradeAnswer("Moi", tiny).ok).toBe(true);
    expect(gradeAnswer("Mo", tiny).ok).toBe(false);
  });

  it("treats a typed minus sign as part of the number", () => {
    const positive: Question = { type: "typeanswer", text: "?", answer: "42", alts: [] };
    const negative: Question = { type: "typeanswer", text: "?", answer: "-42", alts: [] };
    expect(gradeAnswer("-42", positive).ok).toBe(false);
    expect(gradeAnswer("42", negative).ok).toBe(false);
    expect(gradeAnswer("-42", negative).ok).toBe(true);
    expect(gradeAnswer("42", positive).ok).toBe(true);
  });

  it("accepts a number answer with words around it, but not a different number", () => {
    const howMany: Question = { type: "typeanswer", text: "How many counties border Nairobi?", answer: "3", alts: [] };
    expect(gradeAnswer("3", howMany).ok).toBe(true);
    expect(gradeAnswer("3 counties", howMany).ok).toBe(true);
    expect(gradeAnswer("Three counties", howMany).ok).toBe(true);
    expect(gradeAnswer("13 counties", howMany).ok).toBe(false);
    // Word answers that happen to contain a number still need the words.
    const named: Question = { type: "typeanswer", text: "Band?", answer: "Maroon 5", alts: [] };
    expect(gradeAnswer("5", named).ok).toBe(false);
  });

  it("marks blank typed answers wrong", () => {
    expect(gradeAnswer("", typed).ok).toBe(false);
    expect(gradeAnswer("the", typed).ok).toBe(false);
  });
});
