export const QUESTION_TYPES = ["button", "checkbox", "reorder", "range", "typeanswer", "music"] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export type ButtonQuestion = { type: "button"; text: string; options: string[]; answer: string };

export type CheckboxQuestion = { type: "checkbox"; text: string; options: string[]; answers: string[] };

export type ReorderQuestion = { type: "reorder"; text: string; items: string[] };

export type RangeQuestion = { type: "range"; text: string; value: number; min: number; max: number; unit?: string };

export type TypeAnswerQuestion = { type: "typeanswer"; text: string; answer: string; alts: string[] };

export type MusicPart = { answer: string; alts: string[] };

export type MusicAsk = "song" | "artist" | "both";

export type MusicQuestion = {
  type: "music";
  text: string;
  videoId?: string;
  start: number;
  duration: number;
  song?: MusicPart;
  artist?: MusicPart;
};

export type Question =
  | ButtonQuestion
  | CheckboxQuestion
  | ReorderQuestion
  | RangeQuestion
  | TypeAnswerQuestion
  | MusicQuestion;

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
};

export type SubmittedAnswer = string | string[] | number | null | undefined;
