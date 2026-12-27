import { describe, expect, it } from "vitest";
import { emptyDraft } from "./draft";
import { findButtonDraftProblem, findMusicDraftProblem, findRangeNumberProblem } from "./draftProblems";

const button = { ...emptyDraft("button"), correct: "A", wrong: ["B", "C", "D"] as [string, string, string] };

describe("findButtonDraftProblem", () => {
  it("asks for the question, then the answers, treating spaces as blank", () => {
    expect(findButtonDraftProblem(button, "")).toBe("Write the question.");
    expect(findButtonDraftProblem({ ...button, correct: "  " }, "Q")).toBe("Add the correct answer.");
    expect(findButtonDraftProblem({ ...button, wrong: ["B", " ", "D"] }, "Q")).toBe("Add all three wrong answers.");
    expect(findButtonDraftProblem(button, "Q")).toBe("");
  });

  it("needs True or False picked, and leaves other types alone", () => {
    expect(findButtonDraftProblem({ ...button, trueFalse: true }, "Q")).toBe("Pick whether the answer is True or False.");
    expect(findButtonDraftProblem(emptyDraft("range"), "")).toBe("");
  });
});

describe("findMusicDraftProblem", () => {
  const music = { ...emptyDraft("music"), musicLink: "https://youtu.be/dQw4w9WgXcQ", musicStart: "0:10", musicAsk: "both" as const, song: "Song", artist: "Artist" };

  it("accepts a complete one, and one with no link (the host plays the song themselves)", () => {
    expect(findMusicDraftProblem(music)).toBe("");
    expect(findMusicDraftProblem({ ...music, musicLink: " ", musicStart: "" })).toBe("");
  });

  it("checks a link only when there is one: a YouTube video, with a start time", () => {
    expect(findMusicDraftProblem({ ...music, musicLink: "https://example.com/x" })).toContain("isn’t a YouTube video link");
    expect(findMusicDraftProblem({ ...music, musicStart: "soon" })).toBe("Set where the clip starts, like 1:23.");
  });

  it("asks only for the parts teams have to name", () => {
    expect(findMusicDraftProblem({ ...music, song: " " })).toBe("Add the song title.");
    expect(findMusicDraftProblem({ ...music, artist: "" })).toBe("Add the artist.");
    expect(findMusicDraftProblem({ ...music, musicAsk: "song", artist: "" })).toBe("");
    expect(findMusicDraftProblem({ ...music, musicAsk: "artist", song: "" })).toBe("");
  });
});

describe("findRangeNumberProblem", () => {
  const problem = (value: string, min: string, max: string) => {
    const draft = { ...emptyDraft("range"), value, min, max };
    return findRangeNumberProblem(draft, { type: "range", text: "?", value: Number(value || NaN), min: Number(min || NaN), max: Number(max || NaN), unit: "" });
  };

  it("explains what's missing or not a number", () => {
    expect(problem("", "1", "2")).toBe("Add the correct number.");
    expect(problem("abc", "1", "2")).toBe("Use numbers for the answer and the range.");
    expect(problem("5", "1", "")).toContain("Give both ends of the range");
    expect(problem("5", "x", "9")).toBe("Use numbers for the answer and the range.");
    expect(problem("5", "1", "9")).toBe("");
  });

  it("ignores other question types", () => {
    expect(findRangeNumberProblem(emptyDraft("button"), { type: "typeanswer", text: "?", answer: "x", alts: [] })).toBe("");
  });
});
