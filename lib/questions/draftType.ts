import type { TrueFalseAnswer } from "./kinds";
import type { MusicAsk, QuestionType } from "./types";

/**
 * What the question editor holds while the host types. Every type's fields live
 * here at once, so switching type keeps what was already written.
 */
export type QuestionDraft = {
  type: QuestionType;
  text: string;
  /** Button: the correct answer. Type answer: the answer. */
  correct: string;
  /** Button: the 3 wrong answers. */
  wrong: [string, string, string];
  /** Button: true or false instead of four options. The host only picks which is right. */
  trueFalse: boolean;
  trueFalseAnswer: TrueFalseAnswer | "";
  /** Checkbox: 4 options, each marked correct or wrong. */
  checkboxOptions: { text: string; isCorrect: boolean }[];
  /** Type answer: other accepted answers. */
  alts: string[];
  /** Range: typed as text so the host can type freely. */
  value: string;
  min: string;
  max: string;
  unit: string;
  /** Reorder: up to 4 items, in the correct order. */
  items: [string, string, string, string];
  /** Music: the pasted YouTube link, the clip's start ("1:23") and length in seconds, and what teams name. */
  musicLink: string;
  musicStart: string;
  musicDuration: number;
  musicAsk: MusicAsk;
  /** Music: the song title and artist, each with other accepted spellings. */
  song: string;
  songAlts: string[];
  artist: string;
  artistAlts: string[];
  /** Info slide text. */
  body: string;
  /** Info slide image's storage path, or "". */
  image: string;
  /** Info slide check-in poll, answered on phones and not scored. */
  checkinOn: boolean;
  checkinOptions: [string, string, string, string];
};
