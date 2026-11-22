export const QUESTION_TYPES = ["button", "checkbox", "reorder", "range", "typeanswer", "music", "info"] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

/** Pick 1 correct answer from 4 options. */
export type ButtonQuestion = { type: "button"; text: string; options: string[]; answer: string };

/** Tick every correct option: 1 to 3 of 4. */
export type CheckboxQuestion = { type: "checkbox"; text: string; options: string[]; answers: string[] };

/** 2 to 4 items, stored in the correct order. */
export type ReorderQuestion = { type: "reorder"; text: string; items: string[] };

/** A number; anything from min to max counts as right. */
export type RangeQuestion = { type: "range"; text: string; value: number; min: number; max: number; unit?: string };

/** A typed answer, plus other answers that are also accepted. */
export type TypeAnswerQuestion = { type: "typeanswer"; text: string; answer: string; alts: string[] };

/** One thing teams name in a music question: the song or the artist, with other accepted spellings. */
export type MusicPart = { answer: string; alts: string[] };

/** Which parts a music question asks for. */
export type MusicAsk = "song" | "artist" | "both";

/**
 * A YouTube clip the host plays from their own device (the venue screen never shows the video,
 * which would give the answer away). Teams name the song, the artist, or both: 1 point per part.
 */
export type MusicQuestion = {
  type: "music";
  text: string;
  /** The YouTube video id, e.g. "dQw4w9WgXcQ". */
  videoId: string;
  /** Where the clip starts, in seconds. */
  start: number;
  /** How long the clip plays, in seconds (5 to 10). */
  duration: number;
  song?: MusicPart;
  artist?: MusicPart;
};

/** An announcement, ad or check-in. Not scored. */
export type InfoSlide = {
  type: "info";
  text: string;
  body: string;
  /** Storage path of an optional image, e.g. "<org_id>/<uuid>.jpg". */
  image?: string;
  checkin?: { on: boolean; options: string[] };
};

export type Question =
  | ButtonQuestion
  | CheckboxQuestion
  | ReorderQuestion
  | RangeQuestion
  | TypeAnswerQuestion
  | MusicQuestion
  | InfoSlide;

/** A question while the host is still writing it: any field may be missing. */
export type QuestionDraft = {
  type: QuestionType;
  text?: string;
  options?: string[];
  answer?: string;
  answers?: string[];
  items?: string[];
  value?: number | null;
  min?: number | null;
  max?: number | null;
  unit?: string;
  alts?: string[];
  body?: string;
  image?: string;
  checkin?: { on: boolean; options: string[] };
};

/** What a team submitted: an option, a set of options, an order, or typed text. */
export type SubmittedAnswer = string | string[] | number | null | undefined;
