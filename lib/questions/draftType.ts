import type { TrueFalseAnswer } from "./kinds";
import type { MusicAsk, QuestionType } from "./types";

export type QuestionDraft = {
  type: QuestionType;
  text: string;
  correct: string;
  wrong: [string, string, string];
  trueFalse: boolean;
  trueFalseAnswer: TrueFalseAnswer | "";
  checkboxOptions: { text: string; isCorrect: boolean }[];
  alts: string[];
  value: string;
  min: string;
  max: string;
  unit: string;
  items: [string, string, string, string];
  musicLink: string;
  musicStart: string;
  musicDuration: number;
  musicAsk: MusicAsk;
  song: string;
  songAlts: string[];
  artist: string;
  artistAlts: string[];
};
