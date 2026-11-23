import type { QuestionDraft } from "./draft";
import { TRUE_FALSE_OPTIONS } from "./kinds";
import { DEFAULT_CLIP_SECONDS, MUSIC_PROMPTS, parseClipTime, youTubeIdFrom } from "./music";
import { parseNumber } from "./normalize";
import type { Question } from "./types";

const trim = (value: string) => value.trim();

/** The draft's current type as a question, unchecked. Unparsed range numbers become NaN. */
export function buildQuestion(draft: QuestionDraft, text: string): Question {
  switch (draft.type) {
    case "button":
      if (draft.trueFalse) return { type: "button", text, answer: draft.trueFalseAnswer, options: [...TRUE_FALSE_OPTIONS] };
      return { type: "button", text, answer: trim(draft.correct), options: [draft.correct, ...draft.wrong].map(trim) };
    case "checkbox": {
      const options = draft.checkboxOptions.map((option) => trim(option.text));
      const answers = draft.checkboxOptions.filter((option) => option.isCorrect && trim(option.text)).map((option) => trim(option.text));
      return { type: "checkbox", text, options, answers };
    }
    case "reorder":
      return { type: "reorder", text, items: draft.items.map(trim).filter(Boolean) };
    case "range": {
      const value = parseNumber(draft.value) ?? Number.NaN;
      // No range given: only the exact number counts (a year, a count, a record).
      const isExact = !trim(draft.min) && !trim(draft.max);
      const min = isExact ? value : (parseNumber(draft.min) ?? Number.NaN);
      const max = isExact ? value : (parseNumber(draft.max) ?? Number.NaN);
      const unit = trim(draft.unit);
      return { type: "range", text, value, min, max, ...(unit ? { unit } : {}) };
    }
    case "typeanswer":
      return { type: "typeanswer", text, answer: trim(draft.correct), alts: draft.alts.map(trim).filter(Boolean) };
    case "music": {
      const part = (answer: string, alts: string[]) => ({ answer: trim(answer), alts: alts.map(trim).filter(Boolean) });
      return {
        type: "music",
        // Teams see the standard prompt when the host leaves the question blank.
        text: text || MUSIC_PROMPTS[draft.musicAsk],
        videoId: youTubeIdFrom(draft.musicLink) ?? "",
        start: parseClipTime(draft.musicStart) ?? 0,
        duration: draft.musicDuration || DEFAULT_CLIP_SECONDS,
        ...(draft.musicAsk !== "artist" ? { song: part(draft.song, draft.songAlts) } : {}),
        ...(draft.musicAsk !== "song" ? { artist: part(draft.artist, draft.artistAlts) } : {}),
      };
    }
    case "info":
      return {
        type: "info",
        text,
        body: draft.body,
        ...(draft.image ? { image: draft.image } : {}),
        ...(draft.checkinOn ? { checkin: { on: true, options: draft.checkinOptions.map(trim).filter(Boolean) } } : {}),
      };
  }
}
