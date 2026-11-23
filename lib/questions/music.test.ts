import { describe, expect, it } from "vitest";
import { validAnswer } from "@/lib/live/answers";
import { draftFromQuestion, emptyDraft, questionFromDraft } from "./draft";
import { gradeAnswer } from "./grade";
import { formatClipTime, guessSongAndArtist, musicAsk, musicPoints, parseClipTime, startFromLink, youTubeIdFrom } from "./music";
import { fromQuestionColumns, toQuestionColumns } from "./storage";
import type { MusicQuestion } from "./types";

const both: MusicQuestion = {
  type: "music",
  text: "Name the song and the artist",
  videoId: "dQw4w9WgXcQ",
  start: 83,
  duration: 8,
  song: { answer: "Unbwogable", alts: [] },
  artist: { answer: "Gidi Gidi Maji Maji", alts: ["Gidigidi Majimaji"] },
};

describe("YouTube links", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc&t=83", "dQw4w9WgXcQ"],
    ["youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=x", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://vimeo.com/123", null],
    ["not a link", null],
  ])("reads the video id from %s", (link, id) => {
    expect(youTubeIdFrom(link)).toBe(id);
  });

  it("reads a start time from the link and from what the host types", () => {
    expect(startFromLink("https://youtu.be/dQw4w9WgXcQ?t=83")).toBe(83);
    expect(startFromLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m23s")).toBe(83);
    expect(startFromLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseClipTime("1:23")).toBe(83);
    expect(parseClipTime("1:02:03")).toBe(3723);
    expect(parseClipTime("abc")).toBeNull();
    expect(formatClipTime(83)).toBe("1:23");
  });
});

describe("music questions", () => {
  it("is worth 1 point per part asked", () => {
    expect(musicAsk(both)).toBe("both");
    expect(musicPoints(both)).toBe(2);
    expect(musicPoints({ song: both.song })).toBe(1);
  });

  it("marks song and artist separately and strictly, accepting the listed other spellings", () => {
    expect(gradeAnswer(["Unbwogable", "Gidigidi Majimaji"], both)).toMatchObject({ ok: true, points: 2 });
    expect(gradeAnswer(["Unbwogable", "Sauti Sol"], both)).toMatchObject({ ok: false, points: 1 });
    expect(gradeAnswer(["Unbwogabel", "Gidigidi Majimaji"], both)).toMatchObject({ ok: false, points: 1 });
    expect(gradeAnswer(["", ""], both)).toMatchObject({ ok: false, points: 0 });
  });

  it("only marks the part asked", () => {
    const artistOnly: MusicQuestion = { ...both, song: undefined };
    expect(gradeAnswer(["", "gidi gidi maji maji"], artistOnly)).toMatchObject({ ok: true, points: 1 });
  });

  it("stores and reloads the clip and answers", () => {
    expect(fromQuestionColumns(toQuestionColumns(both))).toEqual(both);
  });

  it("refuses a stored music question with nothing to name", () => {
    const columns = toQuestionColumns({ ...both, song: undefined, artist: undefined });
    expect(fromQuestionColumns(columns)).toBeNull();
  });

  it("builds from the editor, reading the link and start time, and explains what's missing", () => {
    const draft = { ...emptyDraft("music"), text: "Name the song", musicLink: "https://youtu.be/dQw4w9WgXcQ", musicStart: "1:23", musicAsk: "song" as const, song: "Unbwogable" };
    expect(questionFromDraft(draft)).toEqual({ question: { type: "music", text: "Name the song", videoId: "dQw4w9WgXcQ", start: 83, duration: 8, song: { answer: "Unbwogable", alts: [] } } });
    expect(questionFromDraft({ ...draft, musicLink: "https://vimeo.com/1" })).toEqual({ problem: "That isn’t a YouTube video link. Copy the link from the video’s Share button." });
    expect(questionFromDraft({ ...draft, musicAsk: "both" })).toEqual({ problem: "Add the artist." });
    expect(draftFromQuestion(both)).toMatchObject({ musicAsk: "both", musicStart: "1:23", song: "Unbwogable", artist: "Gidi Gidi Maji Maji", artistAlts: ["Gidigidi Majimaji"] });
  });

  it("accepts a team's [song, artist] answer and refuses empty or malformed ones", () => {
    const open = { id: "q", type: "music" as const, text: "?", body: null, options: null, items: null, unit: null, musicAsk: "both" as const };
    expect(validAnswer(open, [" Unbwogable ", "Gidi"])).toEqual({ value: ["Unbwogable", "Gidi"] });
    expect(validAnswer(open, ["", ""])).toBeNull();
    expect(validAnswer(open, "Unbwogable")).toBeNull();
  });
});

describe("guessSongAndArtist", () => {
  it.each([
    ["Gidi Gidi Maji Maji – Unbwogable (Official Video)", "", { artist: "Gidi Gidi Maji Maji", song: "Unbwogable" }],
    ["Sauti Sol - Suzanna [Official Music Video]", "", { artist: "Sauti Sol", song: "Suzanna" }],
    ["Malaika", "Fadhili William - Topic", { artist: "Fadhili William", song: "Malaika" }],
    ["Bad Romance", "LadyGagaVEVO", { artist: "LadyGaga", song: "Bad Romance" }],
  ])("reads %s", (title, channel, expected) => {
    expect(guessSongAndArtist(title, channel)).toEqual(expected);
  });
});

