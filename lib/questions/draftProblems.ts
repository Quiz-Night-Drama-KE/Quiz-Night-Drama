import { parseClipTime, youTubeIdFrom } from "./music";
import type { Question } from "./types";
import type { QuestionDraft } from "./draft";

const trim = (value: string) => value.trim();

/** Problems the editor catches before the shared validation: blank button fields. */
export function findButtonDraftProblem(draft: QuestionDraft, text: string): string {
  if (draft.type !== "button") return "";
  if (!text) return "Write the question.";
  if (draft.trueFalse) return draft.trueFalseAnswer ? "" : "Pick whether the answer is True or False.";
  if (!trim(draft.correct)) return "Add the correct answer.";
  if (draft.wrong.some((wrong) => !trim(wrong))) return "Add all three wrong answers.";
  return "";
}

/** Music fields that didn't parse, explained in the host's terms. */
export function findMusicDraftProblem(draft: QuestionDraft): string {
  if (draft.type !== "music") return "";
  // The link is optional: only one that's there has to be a YouTube video, with a start time.
  if (trim(draft.musicLink)) {
    if (!youTubeIdFrom(draft.musicLink)) return "That isn’t a YouTube video link. Copy the link from the video’s Share button.";
    if (parseClipTime(draft.musicStart) === null) return "Set where the clip starts, like 1:23.";
  }
  if (draft.musicAsk !== "artist" && !trim(draft.song)) return "Add the song title.";
  if (draft.musicAsk !== "song" && !trim(draft.artist)) return "Add the artist.";
  return "";
}

/** Range numbers that didn't parse, explained in the host's terms. */
export function findRangeNumberProblem(draft: QuestionDraft, question: Question): string {
  if (question.type !== "range") return "";
  if (Number.isNaN(question.value)) return trim(draft.value) ? "Use numbers for the answer and the range." : "Add the correct number.";
  if (Number.isNaN(question.min) || Number.isNaN(question.max)) {
    return trim(draft.min) && trim(draft.max) ? "Use numbers for the answer and the range." : "Give both ends of the range, or leave both blank to accept only the exact number.";
  }
  return "";
}
