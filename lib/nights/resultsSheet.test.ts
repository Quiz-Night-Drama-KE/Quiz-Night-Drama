import { describe, expect, it } from "vitest";
import { buildResultsSheet, csvCell, LEADING_HEADERS, type NightResults, resultsFileName, sheetNames, toCsv } from "./resultsSheet";

const right = { autoCorrect: true, override: null };
const wrong = { autoCorrect: false, override: null };

/** Two button questions (the second the final bonus, worth 2) and two teams, like a Quiz.com report. */
const night: NightResults = {
  title: "Friday trivia",
  nightDate: "2020-04-18",
  questions: [
    { id: "q1", question: { type: "button", text: "Capital of Kenya?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" }, multiplier: 1 },
    { id: "q2", question: { type: "button", text: "Biggest lake?", options: ["Victoria", "Turkana", "Naivasha", "Baringo"], answer: "Victoria" }, multiplier: 2 },
  ],
  teams: [
    { id: "t1", name: "Quizzly Bears" },
    { id: "t2", name: "Smarty Pints" },
  ],
  answers: [
    { teamId: "t1", questionId: "q1", payload: { value: "Mombasa" }, mark: { ...wrong, maxPoints: 1 }, answerMs: 4000 },
    { teamId: "t2", questionId: "q1", payload: { value: "Nairobi" }, mark: { ...right, maxPoints: 1 }, answerMs: 3000 },
    { teamId: "t2", questionId: "q2", payload: { value: "Victoria" }, mark: { autoCorrect: true, override: null, autoPoints: 2, maxPoints: 2 }, answerMs: 5400 },
  ],
};

describe("buildResultsSheet", () => {
  const rows = buildResultsSheet(night);

  it("lines the 4 header rows up like the template: 11 leading columns, then 4 answer columns and a Score per question", () => {
    expect(rows[0]).toEqual(["Quiz Night Drama results: Friday trivia", ...Array(10).fill(""), ...Array(4).fill("Question 1"), "", ...Array(4).fill("Question 2"), ""]);
    expect(rows[1][0]).toMatch(/Kenya Data Protection Act, 2019/);
    expect(rows[1].slice(11)).toEqual([...Array(4).fill("Capital of Kenya?"), "", ...Array(4).fill("Biggest lake?"), ""]);
    expect(rows[2]).toEqual([...Array(11).fill(""), "Answer 1", "Answer 2", "Answer 3", "Answer 4", "", "Answer 1", "Answer 2", "Answer 3", "Answer 4", ""]);
    expect(rows[3]).toEqual([...LEADING_HEADERS, "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Score", "Victoria", "Turkana", "Naivasha", "Baringo", "Score"]);
    expect(rows[3][10]).toBe("Date UTC±0:00");
    expect(rows.every((row) => row.length === 21)).toBe(true);
  });

  it("lists teams by place with 1 for a right pick, 0 for a wrong one, and - when a team didn't answer", () => {
    expect(rows[4]).toEqual(["Smarty Pints", "", "", "-", "", 1, 3, 8, 2, 2, "April 18, 2020", 1, "", "", "", 1, 1, "", "", "", 2]);
    expect(rows[5]).toEqual(["Quizzly Bears", "", "", "-", "", 2, 0, 4, 1, 0, "April 18, 2020", "", 0, "", "", 0, "", "", "", "", "-"]);
  });

  it("ends with how many teams picked each option", () => {
    expect(rows.at(-1)).toEqual([...Array(10).fill(""), "Answered count", 1, 1, 0, 0, "", 1, 0, 0, 0, ""]);
    expect(rows).toHaveLength(7);
  });

  it("maps other question types into the 4 columns and skips info slides", () => {
    const sheet = buildResultsSheet({
      title: "Mixed",
      nightDate: "2026-11-20",
      questions: [
        { id: "tf", question: { type: "button", text: "The sun is a star.", options: ["True", "False"], answer: "True" }, multiplier: 1 },
        { id: "info", question: { type: "info", text: "Break", body: "" }, multiplier: 1 },
        { id: "typed", question: { type: "typeanswer", text: "Longest river?", answer: "Nile", alts: ["River Nile"] }, multiplier: 1 },
        { id: "num", question: { type: "range", text: "Counties in Kenya?", value: 47, min: 47, max: 47 }, multiplier: 1 },
        { id: "box", question: { type: "checkbox", text: "Which are planets?", options: ["Mars", "Moon", "Venus", "Sun"], answers: ["Mars", "Venus"] }, multiplier: 1 },
        { id: "order", question: { type: "reorder", text: "Oldest first", items: ["Kenyatta", "Moi", "Kibaki"] }, multiplier: 1 },
        { id: "song", question: { type: "music", text: "Name it", videoId: "x", start: 0, duration: 5, song: { answer: "Jambo Bwana", alts: [] }, artist: { answer: "Them Mushrooms", alts: [] } }, multiplier: 1 },
      ],
      teams: [{ id: "t", name: "Team" }],
      answers: [
        { teamId: "t", questionId: "tf", payload: { value: "False" }, mark: wrong, answerMs: 1000 },
        { teamId: "t", questionId: "typed", payload: { value: "nile" }, mark: right, answerMs: 1000 },
        { teamId: "t", questionId: "num", payload: { value: "46" }, mark: wrong, answerMs: 1000 },
        { teamId: "t", questionId: "box", payload: { value: ["Mars", "Moon"] }, mark: wrong, answerMs: 1000 },
        { teamId: "t", questionId: "order", payload: { value: ["Kenyatta", "Kibaki", "Moi"] }, mark: wrong, answerMs: 1000 },
        { teamId: "t", questionId: "song", payload: { value: ["Jambo Bwana", "Sauti Sol"] }, mark: { autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 }, answerMs: 1000 },
      ],
    });
    const questionBlocks = (row: (string | number)[]) => Array.from({ length: 6 }, (_, index) => row.slice(11 + index * 5, 16 + index * 5));
    // The info slide is left out: 6 questions, numbered 1 to 6.
    expect(sheet[0].at(-2)).toBe("Question 6");
    expect(questionBlocks(sheet[3])).toEqual([
      ["True", "False", "", "", "Score"],
      ["Nile / River Nile", "", "", "", "Score"],
      ["47", "", "", "", "Score"],
      ["Mars", "Moon", "Venus", "Sun", "Score"],
      ["Kenyatta", "Moi", "Kibaki", "", "Score"],
      ["Song: Jambo Bwana", "Artist: Them Mushrooms", "", "", "Score"],
    ]);
    expect(questionBlocks(sheet[4])).toEqual([
      ["", 0, "", "", 0],
      ["nile", "", "", "", 1],
      ["46", "", "", "", 0],
      [1, 0, "", "", 0],
      [1, 0, 0, "", 0],
      ["Jambo Bwana", "Sauti Sol", "", "", 1],
    ]);
    expect(questionBlocks(sheet[5])).toEqual([
      [0, 1, "", "", ""],
      [1, "", "", "", ""],
      [1, "", "", "", ""],
      [1, 1, 0, 0, ""],
      [1, 1, 1, "", ""],
      [1, 1, "", "", ""],
    ]);
  });

  it("gives an imported night without teams its header rows only", () => {
    const imported = buildResultsSheet({ ...night, teams: [], answers: [] });
    expect(imported).toHaveLength(4);
    expect(imported[3].slice(11, 16)).toEqual(["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Score"]);
  });
});

describe("CSV", () => {
  it("quotes commas, quotes and line breaks, keeps - as is and guards formulas", () => {
    expect(csvCell('Say "hi", then\ngo')).toBe('"Say ""hi"", then\ngo"');
    expect(csvCell("April 18, 2020")).toBe('"April 18, 2020"');
    expect(csvCell("-")).toBe("-");
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell(-3)).toBe("-3");
    expect(toCsv([["a", 1], ["b", ""]])).toBe("a,1\r\nb,\r\n");
  });
});

describe("names", () => {
  it("names files by date and title", () => {
    expect(resultsFileName({ title: "Fri: trivia?", nightDate: "2026-11-20" }, "csv")).toBe("2026-11-20 Fri trivia results.csv");
  });

  it("keeps sheet names short, valid and unique", () => {
    const names = sheetNames([
      { title: "A very long quiz night title [special]", nightDate: "2026-11-20" },
      { title: "A very long quiz night title [special]", nightDate: "2026-11-20" },
      { title: "x/y", nightDate: "2026-11-13" },
    ]);
    expect(names.every((name) => name.length <= 31 && !/[\\/?*[\]:]/.test(name))).toBe(true);
    expect(new Set(names).size).toBe(3);
    expect(names[1]).toMatch(/\(2\)$/);
  });
});
