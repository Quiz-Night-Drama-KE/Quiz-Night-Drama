import { buildQuestion } from "./buildQuestion";
import { isTrueFalseOptions, type QuestionKind, typeOfKind } from "./kinds";
import { DEFAULT_CLIP_SECONDS, formatClipTime, musicAsk, youTubeWatchUrl } from "./music";
import type { QuestionDraft } from "./draftType";
import type { Question, QuestionType } from "./types";

export type { QuestionDraft } from "./draftType";
import { findButtonDraftProblem, findMusicDraftProblem, findRangeNumberProblem } from "./draftProblems";
import { findQuestionProblem } from "./validate";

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
  };
}

/** A new draft of a kind: "true or false" is a button question set to True/False. */
export function draftForKind(kind: QuestionKind): QuestionDraft {
  return withKind(emptyDraft(typeOfKind(kind)), kind);
}

/** The draft turned into another kind of the same type (button and true or false). */
export function withKind(draft: QuestionDraft, kind: QuestionKind): QuestionDraft {
  if (kind === "truefalse") return { ...draft, trueFalse: true };
  if (kind === "button") return { ...draft, trueFalse: false };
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
        musicLink: question.videoId ? youTubeWatchUrl(question.videoId, question.start) : "",
        musicStart: formatClipTime(question.start),
        musicDuration: question.duration,
        musicAsk: musicAsk(question),
        song: question.song?.answer ?? "",
        songAlts: question.song?.alts.length ? question.song.alts : [""],
        artist: question.artist?.answer ?? "",
        artistAlts: question.artist?.alts.length ? question.artist.alts : [""],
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
