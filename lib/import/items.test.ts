import { describe, expect, it } from "vitest";
import { candidatesFromMyQuiz, candidatesFromTable, classifyCandidates, completeQuestion, defaultQuizTitle, mostCommonDate } from "./items";
import { findHeaderRow, guessColumnMap } from "./table";

const table = [
  ["Quiz export"],
  ["Question", "Correct answer", "Accepted", "Options", "Type", "Date used"],
  ["Capital of Kenya ?", "Nairobi", "", "Mombasa | Nairobi | Kisumu | Nakuru", "", "2020-04-18"],
  ["Who sang Unbwogable?", "Gidi Gidi Maji Maji", "Gidi Gidi", "", "", "2020-04-18"],
  ["Which are lakes?", "Victoria | Turkana", "", "Victoria|Tana|Turkana|Athi", "", "2020-04-11"],
  ["How tall is Mt Kenya (m)?", "5199", "", "", "Range", ""],
  ["Who is the current Kenyan president?", "William Ruto", "", "", "", ""],
  ["What is the capital of Kenya?", "Nairobi", "", "", "", ""],
  ["Name a Kenyan lake", "", "", "", "", ""],
  ["", "Orphan answer", "", "", "", ""],
];

function tableItems(library: string[] = []) {
  const header = findHeaderRow(table);
  const map = guessColumnMap(table[header]);
  return classifyCandidates(candidatesFromTable(table.slice(header + 1), map), library);
}

describe("reading a question table", () => {
  it("finds the header row below a title and guesses the columns", () => {
    expect(findHeaderRow(table)).toBe(1);
    expect(guessColumnMap(table[1])).toEqual({ question: 0, answer: 1, alternatives: 2, options: 3, type: 4, date_used: 5 });
  });

  it("works out each question's type and answer", () => {
    const drafts = tableItems().map((item) => item.draft);
    expect(drafts[0]).toEqual({ type: "button", text: "Capital of Kenya?", options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], answer: "Nairobi" });
    expect(drafts[1]).toEqual({ type: "typeanswer", text: "Who sang Unbwogable?", answer: "Gidi Gidi Maji Maji", alts: ["Gidi Gidi"] });
    expect(drafts[2]).toMatchObject({ type: "checkbox", answers: ["Victoria", "Turkana"] });
    expect(drafts[3]).toEqual({ type: "range", text: "How tall is Mt Kenya (m)?", value: 5199, min: 5199, max: 5199 });
  });

  it("sorts rows into ready, to review, duplicate and missing", () => {
    expect(tableItems().map((item) => [item.status, item.reason])).toEqual([
      ["ready", ""],
      ["ready", ""],
      ["ready", ""],
      ["review", "Give a range from one number to a higher one, so near misses count. Fix it before approving."],
      ["review", "Time-sensitive wording. Check the answer is still true."],
      ["duplicate", "Looks like a question already in your library: “Capital of Kenya?”"],
      ["missing", "The answer is missing. Add it to import this question."],
      ["missing", "This row has no question text."],
    ]);
  });

  it("flags questions already in the library", () => {
    expect(tableItems(["Who sang “Unbwogable”?"])[1]).toMatchObject({ status: "duplicate" });
  });

  it("uses the most common date the rows were used on", () => {
    const map = guessColumnMap(table[1]);
    expect(mostCommonDate(table.slice(2), map)).toBe("2020-04-18");
  });
});

describe("reading a MyQuiz export", () => {
  const quiz = {
    date: "2020-04-18",
    players: 3,
    questions: [
      { text: "Capital of Kenya?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], correct: ["Nairobi"], stats: { played: 3, correct: 2 } },
      { text: "Which are lakes?", options: ["Victoria", "Turkana", "Tana", "Athi"], correct: ["Victoria", "Turkana"], stats: { played: 3, correct: 1 } },
      { text: "Who is the reigning AFCON champion?", options: ["Senegal", "Egypt", "Ivory Coast", "Nigeria"], correct: ["Senegal"], stats: { played: 3, correct: 3 } },
      { text: "Hardest one?", options: ["A", "B", "C", "D"], correct: [], stats: { played: 3, correct: 0 } },
    ],
  };
  const items = classifyCandidates(candidatesFromMyQuiz(quiz), []);

  it("makes Button and Checkbox questions and keeps the stats", () => {
    expect(items[0]).toMatchObject({ status: "ready", draft: { type: "button", answer: "Nairobi" }, stats: { played: 3, correct: 2 } });
    expect(items[1]).toMatchObject({ status: "ready", draft: { type: "checkbox", answers: ["Victoria", "Turkana"] } });
  });

  it("asks to check time-sensitive answers against the date played", () => {
    expect(items[2]).toMatchObject({ status: "review", reason: "Time-sensitive: “Senegal” was right on 18 Apr 2020. Check it’s still true." });
  });

  it("asks for the answer when nobody got it right", () => {
    expect(items[3]).toMatchObject({ status: "review", reason: expect.stringContaining("Pick the answer.") });
    expect(completeQuestion(items[3].draft)).toBeNull();
  });
});

describe("completeQuestion", () => {
  it("returns a valid question when nothing's missing", () => {
    expect(completeQuestion({ type: "typeanswer", text: "Duo?", answer: "Gidi Gidi" })).toEqual({ type: "typeanswer", text: "Duo?", answer: "Gidi Gidi", alts: [] });
    expect(completeQuestion({ type: "range", text: "?", value: 5, min: 4, max: 6 })).toMatchObject({ value: 5 });
  });

  it("returns null when an answer is missing", () => {
    expect(completeQuestion({ type: "button", text: "?", options: ["A", "B", "C", "D"], answer: "" })).toBeNull();
    expect(completeQuestion({ type: "range", text: "?", value: null, min: null, max: null })).toBeNull();
  });
});

describe("defaultQuizTitle", () => {
  it("names the quiz after its date", () => {
    expect(defaultQuizTitle("2020-04-18")).toBe("Quiz on 18 Apr 2020");
    expect(defaultQuizTitle("")).toBe("Imported quiz");
  });
});

describe("duplicate threshold", () => {
  it("needs 70% of keywords shared, so a reworded question with an extra word isn't flagged", () => {
    const items = classifyCandidates(
      candidatesFromTable([["What is the capital city of Kenya?", "Nairobi"]], { question: 0, answer: 1, alternatives: null, options: null, type: null, date_used: null }),
      ["Capital of Kenya?"],
    );
    expect(items[0].status).toBe("ready");
  });
});

describe("optionToReplace and withNewAnswer", () => {
  const options = ["Zozibini Tunzi", "Catriona Gray", "Iris Mittenaere", "Pia Wurtzbach"];

  it("keeps the options when the new answer is already one", async () => {
    const { optionToReplace, withNewAnswer } = await import("./items");
    expect(optionToReplace(options, "Catriona Gray", "Zozibini Tunzi")).toBeUndefined();
    expect(withNewAnswer({ type: "button", options, answer: "Zozibini Tunzi" }, "Catriona Gray")).toMatchObject({ answer: "Catriona Gray", options });
  });

  it("replaces the last wrong option, keeping the old answer as a distractor", async () => {
    const { withNewAnswer } = await import("./items");
    expect(withNewAnswer({ type: "button", options, answer: "Pia Wurtzbach" }, " New Winner ")).toMatchObject({
      answer: "New Winner",
      options: ["Zozibini Tunzi", "Catriona Gray", "New Winner", "Pia Wurtzbach"],
    });
  });

  it("just sets the answer for typed-answer questions", async () => {
    const { withNewAnswer } = await import("./items");
    expect(withNewAnswer({ type: "typeanswer", answer: "Old" }, "New")).toEqual({ type: "typeanswer", answer: "New" });
  });
});
