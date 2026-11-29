import { buildQuestion } from "./buildQuestion";
import { isTrueFalseOptions, type QuestionKind, type TrueFalseAnswer, typeOfKind } from "./kinds";
import { DEFAULT_CLIP_SECONDS, formatClipTime, musicAsk, youTubeWatchUrl } from "./music";
import type { MusicAsk, Question, QuestionType } from "./types";
import { findButtonDraftProblem, findMusicDraftProblem, findRangeNumberProblem } from "./draftProblems";
import { findQuestionProblem } from "./validate";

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

export const DEFAULT_CHECKIN_OPTIONS: QuestionDraft["checkinOptions"] = ["Loving it", "All good", "Too hard", "Too easy"];

export function emptyDraft(type: QuestionType = "button"): QuestionDraft {
  return {
    type,
    text: "",
    correct: "",
    wrong: ["", "", ""],
    trueFalse: false,
    trueFalseAnswer: "",
    checkboxOptions: [
      { text: "", isCorrect: true },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ],
    alts: [""],
    value: "",
    min: "",
    max: "",
    unit: "",
    items: ["", "", "", ""],
    musicLink: "",
    musicStart: "0:00",
    musicDuration: DEFAULT_CLIP_SECONDS,
    musicAsk: "song",
    song: "",
    songAlts: [""],
    artist: "",
    artistAlts: [""],
    body: "",
    image: "",
    checkinOn: false,
    checkinOptions: [...DEFAULT_CHECKIN_OPTIONS],
  };
}

/** A new draft of a kind: "true or false" is a button question set to True/False, "poll" an info slide with its check-in on and blank choices. */
export function draftForKind(kind: QuestionKind): QuestionDraft {
  return withKind(emptyDraft(typeOfKind(kind)), kind);
}

/** The draft turned into another kind of the same type (button and true or false, info slide and poll). */
export function withKind(draft: QuestionDraft, kind: QuestionKind): QuestionDraft {
  if (kind === "truefalse") return { ...draft, trueFalse: true };
  if (kind === "button") return { ...draft, trueFalse: false };
  if (kind === "poll") {
    // Untouched suggested check-in choices make way for the host's own.
    const isUntouched = draft.checkinOptions.every((option, index) => option === DEFAULT_CHECKIN_OPTIONS[index]);
    return { ...draft, checkinOn: true, checkinOptions: isUntouched ? ["", "", "", ""] : draft.checkinOptions };
  }
  if (kind === "info") return { ...draft, checkinOn: false };
  return draft;
}

/** Opens an existing question in the editor. */
export function draftFromQuestion(question: Question): QuestionDraft {
  const draft = { ...emptyDraft(question.type), text: question.text };
  switch (question.type) {
    case "button": {
      const wrong = question.options.filter((option) => option !== question.answer);
      if (isTrueFalseOptions(question.options)) {
        return { ...draft, trueFalse: true, trueFalseAnswer: question.answer === "False" ? "False" : "True" };
      }
      return { ...draft, correct: question.answer, wrong: [wrong[0] ?? "", wrong[1] ?? "", wrong[2] ?? ""] };
    }
    case "checkbox":
      return {
        ...draft,
        checkboxOptions: question.options.map((option) => ({ text: option, isCorrect: question.answers.includes(option) })),
      };
    case "reorder":
      return { ...draft, items: [0, 1, 2, 3].map((index) => question.items[index] ?? "") as QuestionDraft["items"] };
    case "range":
      return { ...draft, value: String(question.value), min: String(question.min), max: String(question.max), unit: question.unit ?? "" };
    case "typeanswer":
      return { ...draft, correct: question.answer, alts: question.alts.length ? question.alts : [""] };
    case "music":
      return {
        ...draft,
        musicLink: youTubeWatchUrl(question.videoId, question.start),
        musicStart: formatClipTime(question.start),
        musicDuration: question.duration,
        musicAsk: musicAsk(question),
        song: question.song?.answer ?? "",
        songAlts: question.song?.alts.length ? question.song.alts : [""],
        artist: question.artist?.answer ?? "",
        artistAlts: question.artist?.alts.length ? question.artist.alts : [""],
      };
    case "info":
      return {
        ...draft,
        body: question.body,
        image: question.image ?? "",
        checkinOn: !!question.checkin?.on,
        checkinOptions: question.checkin?.on
          ? ([0, 1, 2, 3].map((index) => question.checkin?.options[index] ?? "") as QuestionDraft["checkinOptions"])
          : draft.checkinOptions,
      };
  }
}

/**
 * Turns the draft into a question, or explains what's missing.
 * Button options keep the correct answer first; the server shuffles them when saving.
 */
export function questionFromDraft(draft: QuestionDraft): { question: Question } | { problem: string } {
  const text = draft.text.trim();
  const buttonProblem = findButtonDraftProblem(draft, text);
  if (buttonProblem) return { problem: buttonProblem };
  const musicProblem = findMusicDraftProblem(draft);
  if (musicProblem) return { problem: musicProblem };
  const question = buildQuestion(draft, text);
  const problem = findRangeNumberProblem(draft, question) || findQuestionProblem(question);
  return problem ? { problem } : { question };
}
