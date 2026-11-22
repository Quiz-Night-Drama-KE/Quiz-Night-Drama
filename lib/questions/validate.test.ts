import { describe, expect, it } from "vitest";
import { findQuestionProblem } from "./validate";

const options = ["Nairobi", "Mombasa", "Kisumu", "Nakuru"];

describe("findQuestionProblem", () => {
  it("needs question text, or a title for info slides", () => {
    expect(findQuestionProblem({ type: "typeanswer", text: "  ", answer: "x" })).toBe("Write the question.");
    expect(findQuestionProblem({ type: "info", text: "" })).toBe("Add a title.");
  });

  it("accepts a complete button question", () => {
    expect(findQuestionProblem({ type: "button", text: "Capital?", options, answer: "Nairobi" })).toBe("");
  });

  it("needs exactly 4 distinct, non-empty options", () => {
    expect(findQuestionProblem({ type: "button", text: "?", options: ["A", "B", "C"], answer: "A" })).toBe("Needs exactly 4 options; this has 3.");
    expect(findQuestionProblem({ type: "button", text: "?", options: ["A", "B", "", "D"], answer: "A" })).toBe("Needs exactly 4 options; this has 3.");
    expect(findQuestionProblem({ type: "checkbox", text: "?", options: ["A", "a", "C", "D"], answers: ["A"] })).toBe("Two of the options are the same.");
  });

  it("needs the button answer to be one of the options", () => {
    expect(findQuestionProblem({ type: "button", text: "?", options })).toBe("Pick the correct option.");
    expect(findQuestionProblem({ type: "button", text: "?", options, answer: "Eldoret" })).toBe("The answer isn’t one of the 4 options.");
  });

  it("needs at least one checkbox answer, all from the options", () => {
    expect(findQuestionProblem({ type: "checkbox", text: "?", options, answers: [] })).toBe("Tick at least one correct option.");
    expect(findQuestionProblem({ type: "checkbox", text: "?", options, answers: ["Eldoret"] })).toBe("A correct answer isn’t one of the options.");
    expect(findQuestionProblem({ type: "checkbox", text: "?", options, answers: ["Nairobi", "Kisumu"] })).toBe("");
  });

  it("needs 2 to 4 distinct reorder items", () => {
    expect(findQuestionProblem({ type: "reorder", text: "?", items: ["A", ""] })).toBe("Needs 2 to 4 items; this has 1.");
    expect(findQuestionProblem({ type: "reorder", text: "?", items: ["A", "B", "C", "D", "E"] })).toBe("Needs 2 to 4 items; this has 5.");
    expect(findQuestionProblem({ type: "reorder", text: "?", items: ["Moi", "moi"] })).toBe("Two items are the same.");
    expect(findQuestionProblem({ type: "reorder", text: "?", items: ["Kenyatta", "Moi"] })).toBe("");
  });

  it("needs a range value inside min..max", () => {
    expect(findQuestionProblem({ type: "range", text: "?", value: 5, min: null, max: 10 })).toBe("Set the correct number and the accepted range.");
    expect(findQuestionProblem({ type: "range", text: "?", value: 5, min: 10, max: 1 })).toBe("The range starts above where it ends.");
    expect(findQuestionProblem({ type: "range", text: "?", value: 11, min: 1, max: 10 })).toBe("The correct number must sit inside the accepted range.");
    // An exact answer (a year, a count) is fine: lowest and highest are the number itself.
    expect(findQuestionProblem({ type: "range", text: "?", value: 1963, min: 1963, max: 1963 })).toBe("");
    expect(findQuestionProblem({ type: "range", text: "?", value: 0, min: -1, max: 1 })).toBe("");
  });

  it("needs a typed answer", () => {
    expect(findQuestionProblem({ type: "typeanswer", text: "?", answer: " " })).toBe("Add the answer.");
  });

  it("needs 2 check-in choices when a check-in is on", () => {
    expect(findQuestionProblem({ type: "info", text: "Hi", checkin: { on: true, options: ["Yes", ""] } })).toBe("A check-in needs at least 2 choices.");
    expect(findQuestionProblem({ type: "info", text: "Hi", checkin: { on: false, options: [] } })).toBe("");
  });
});
