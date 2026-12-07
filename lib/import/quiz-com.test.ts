import { describe, expect, it } from "vitest";
import { parseQuizComExport } from "./quiz-com";

// The shape of a Quiz.com results export: question text above "Answer n" headers,
// option texts below them, one row per player, then a summary row.
const exportRows = [
  ["Quiz.com results"],
  ["", "", "", "Capital of Kenya ?", "", "", "", "", "Which are lakes?", "", "", "", ""],
  ["Player", "Email", "Answer 1", "Answer 2", "Answer 3", "Answer 4", "Score", "Answer 1", "Answer 2", "Answer 3", "Answer 4", "Score"],
  ["Name", "Email", "Date", "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Score", "Victoria", "Turkana", "Tana", "Athi", "Score"],
  ["Wanjiku", "w@example.com", "2020-04-18", "1", "", "", "", "1", "1", "", "", "", "1"],
  ["Otieno", "o@example.com", "2020-04-18", "", "0", "", "", "0", "", "1", "", "", "1"],
  ["Achieng", "a@example.com", "2020-04-18", "1", "", "", "", "1", "", "", "0", "", "0"],
  ["Answered count", "", "", "3", "", "", "", "", "3"],
];

describe("parseQuizComExport", () => {
  it("reads questions, options and the date", () => {
    const result = parseQuizComExport(exportRows);
    expect(result).not.toBeNull();
    expect(result!.date).toBe("2020-04-18");
    expect(result!.players).toBe(3);
    expect(result!.questions.map((question) => question.text)).toEqual(["Capital of Kenya?", "Which are lakes?"]);
    expect(result!.questions[0].options).toEqual(["Nairobi", "Mombasa", "Kisumu", "Nakuru"]);
  });

  it("works out correct answers from the options that scored", () => {
    const [capital, lakes] = parseQuizComExport(exportRows)!.questions;
    expect(capital.correct).toEqual(["Nairobi"]);
    expect(lakes.correct).toEqual(["Victoria", "Turkana"]);
  });

  it("counts how many players answered and got it right", () => {
    const [capital, lakes] = parseQuizComExport(exportRows)!.questions;
    expect(capital.stats).toEqual({ played: 3, correct: 2 });
    expect(lakes.stats).toEqual({ played: 3, correct: 2 });
  });

  it("never returns player names or emails", () => {
    const json = JSON.stringify(parseQuizComExport(exportRows));
    expect(json).not.toMatch(/Wanjiku|Otieno|Achieng|example\.com/);
  });

  it("leaves correct empty when nobody got a question right", () => {
    const rows = exportRows.map((row) => [...row]);
    for (const player of rows.slice(4, 7)) player[3] = player[3] === "1" ? "0" : player[3];
    expect(parseQuizComExport(rows)!.questions[0].correct).toEqual([]);
  });

  it("returns null for a plain question table", () => {
    expect(parseQuizComExport([["Question", "Answer"], ["Capital of Kenya?", "Nairobi"]])).toBeNull();
    expect(parseQuizComExport([])).toBeNull();
  });
});
