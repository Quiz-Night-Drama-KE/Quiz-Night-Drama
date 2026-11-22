import { z } from "zod";
import type { Json } from "@/lib/database.types";
import { questionSchema } from "./schema";
import type { Question } from "./types";

/** The columns a question's content is stored in. `answer` holds the type-specific part as JSON. */
export type QuestionColumns = {
  type: Question["type"];
  text: string;
  body: string | null;
  options: Json | null;
  answer: Json;
};

/** Splits a question into its table columns. */
export function toQuestionColumns(question: Question): QuestionColumns {
  const base = { type: question.type, text: question.text, body: null, options: null };
  switch (question.type) {
    case "button":
      return { ...base, options: question.options, answer: { value: question.answer } };
    case "checkbox":
      return { ...base, options: question.options, answer: { answers: question.answers } };
    case "reorder":
      return { ...base, answer: { items: question.items } };
    case "range":
      return {
        ...base,
        answer: { value: question.value, min: question.min, max: question.max, ...(question.unit ? { unit: question.unit } : {}) },
      };
    case "typeanswer":
      return { ...base, answer: { value: question.answer, alts: question.alts } };
    case "music":
      return {
        ...base,
        answer: {
          clip: { videoId: question.videoId, start: question.start, duration: question.duration },
          ...(question.song ? { song: question.song } : {}),
          ...(question.artist ? { artist: question.artist } : {}),
        },
      };
    case "info":
      return {
        ...base,
        body: question.body,
        answer: { ...(question.checkin ? { checkin: question.checkin } : {}), ...(question.image ? { image: question.image } : {}) },
      };
  }
}

const storedAnswer = z.record(z.string(), z.unknown());

/**
 * Rebuilds a question from its columns, or returns null when the stored data
 * doesn't make a valid question (so a bad row can't crash a page).
 */
export function fromQuestionColumns(columns: { type: string; text: string; body: string | null; options: Json | null; answer: Json }): Question | null {
  const answer = storedAnswer.safeParse(columns.answer);
  if (!answer.success) return null;
  const stored = answer.data;
  const candidate = (() => {
    switch (columns.type) {
      case "button":
        return { type: "button", text: columns.text, options: columns.options, answer: stored.value };
      case "checkbox":
        return { type: "checkbox", text: columns.text, options: columns.options, answers: stored.answers };
      case "reorder":
        return { type: "reorder", text: columns.text, items: stored.items };
      case "range":
        return { type: "range", text: columns.text, value: stored.value, min: stored.min, max: stored.max, unit: stored.unit };
      case "typeanswer":
        return { type: "typeanswer", text: columns.text, answer: stored.value, alts: stored.alts ?? [] };
      case "music": {
        const clip = (stored.clip ?? {}) as Record<string, unknown>;
        return { type: "music", text: columns.text, videoId: clip.videoId, start: clip.start, duration: clip.duration, song: stored.song, artist: stored.artist };
      }
      case "info":
        return { type: "info", text: columns.text, body: columns.body ?? "", checkin: stored.checkin, image: stored.image };
      default:
        return null;
    }
  })();
  const parsed = questionSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/** The answer as the host reads it, e.g. "Kenyatta → Moi → Kibaki". */
export function describeAnswer(question: Question): string {
  switch (question.type) {
    case "button":
      return question.answer;
    case "checkbox":
      return question.answers.join(" + ");
    case "reorder":
      return question.items.join(" → ");
    case "range":
      const value = question.unit ? `${question.value} ${question.unit}` : String(question.value);
      return question.min === question.max ? value : `${value} (accepts ${question.min}–${question.max})`;
    case "typeanswer":
      return question.alts.length ? `${question.answer} (also ${question.alts.join(", ")})` : question.answer;
    case "music": {
      const part = (label: string, value?: { answer: string; alts: string[] }) =>
        value ? `${label}: ${value.alts.length ? `${value.answer} (also ${value.alts.join(", ")})` : value.answer}` : "";
      return [part("Song", question.song), part("Artist", question.artist)].filter(Boolean).join(" · ");
    }
    case "info":
      return "Info slide";
  }
}
