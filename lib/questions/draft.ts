import { buildQuestion } from "./buildQuestion";
import { isTrueFalseOptions, type QuestionKind, type TrueFalseAnswer, typeOfKind } from "./kinds";
import { DEFAULT_CLIP_SECONDS, formatClipTime, musicAsk, parseClipTime, youTubeIdFrom, youTubeWatchUrl } from "./music";
import type { MusicAsk, Question, QuestionType } from "./types";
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

const trim = (value: string) => value.trim();

/** Problems the editor catches before the shared validation: blank button fields. */
function findButtonDraftProblem(draft: QuestionDraft, text: string): string {
  if (draft.type !== "button") return "";
  if (!text) return "Write the question.";
  if (draft.trueFalse) return draft.trueFalseAnswer ? "" : "Pick whether the answer is True or False.";
  if (!trim(draft.correct)) return "Add the correct answer.";
  if (draft.wrong.some((wrong) => !trim(wrong))) return "Add all three wrong answers.";
  return "";
}

/** Music fields that didn't parse, explained in the host's terms. */
function findMusicDraftProblem(draft: QuestionDraft): string {
  if (draft.type !== "music") return "";
  if (!youTubeIdFrom(draft.musicLink)) return trim(draft.musicLink) ? "That isn’t a YouTube video link. Copy the link from the video’s Share button." : "Paste the YouTube link for the song.";
  if (parseClipTime(draft.musicStart) === null) return "Set where the clip starts, like 1:23.";
  if (draft.musicAsk !== "artist" && !trim(draft.song)) return "Add the song title.";
  if (draft.musicAsk !== "song" && !trim(draft.artist)) return "Add the artist.";
  return "";
}

/** Range numbers that didn't parse, explained in the host's terms. */
function findRangeNumberProblem(draft: QuestionDraft, question: Question): string {
  if (question.type !== "range") return "";
  if (Number.isNaN(question.value)) return trim(draft.value) ? "Use numbers for the answer and the range." : "Add the correct number.";
  if (Number.isNaN(question.min) || Number.isNaN(question.max)) {
    return trim(draft.min) && trim(draft.max) ? "Use numbers for the answer and the range." : "Give both ends of the range, or leave both blank to accept only the exact number.";
  }
  return "";
}

/**
 * Turns the draft into a question, or explains what's missing.
 * Button options keep the correct answer first; the server shuffles them when saving.
 */
export function questionFromDraft(draft: QuestionDraft): { question: Question } | { problem: string } {
  const text = trim(draft.text);
  const buttonProblem = findButtonDraftProblem(draft, text);
  if (buttonProblem) return { problem: buttonProblem };
  const musicProblem = findMusicDraftProblem(draft);
  if (musicProblem) return { problem: musicProblem };
  const question = buildQuestion(draft, text);
  const problem = findRangeNumberProblem(draft, question) || findQuestionProblem(question);
  return problem ? { problem } : { question };
}
