import { z } from "zod";
import { gradeAnswer } from "@/lib/questions/grade";
import type { MusicAsk, Question, SubmittedAnswer } from "@/lib/questions/types";

/** What a team can see of a question while it's open: no correct answer. */
export type OpenQuestion = {
  id: string;
  type: Question["type"];
  text: string;
  body: string | null;
  options: string[] | null;
  /** Reorder items in a scrambled order. */
  items: string[] | null;
  unit: string | null;
  /** Info slides: the image's URL and, when a check-in is on, its choices. */
  imageUrl?: string | null;
  checkinOptions?: string[] | null;
  /** Music: what teams name (the clip itself plays from the host's device and never reaches phones). */
  musicAsk?: MusicAsk | null;
};

const sortedKey = (values: string[]) => [...values].sort((a, b) => a.localeCompare(b)).join("\u0000");

/** True when both lists hold exactly the same items, in any order. */
const isSameSet = (values: string[], items: string[]) => values.length === items.length && sortedKey(values) === sortedKey(items);

export type AnswerPayload = { value: string | string[] };

/**
 * Checks a team's answer has the right shape for its question: an existing
 * option, a set of options, every item exactly once, or short text.
 */
export function validAnswer(question: OpenQuestion, value: unknown): AnswerPayload | null {
  const options = question.options ?? [];
  const text = z.string().max(100);
  switch (question.type) {
    case "button": {
      const parsed = text.safeParse(value);
      return parsed.success && options.includes(parsed.data) ? { value: parsed.data } : null;
    }
    case "checkbox": {
      const parsed = z.array(text).max(4).safeParse(value);
      if (!parsed.success || parsed.data.some((choice) => !options.includes(choice))) return null;
      return { value: options.filter((option) => parsed.data.includes(option)) };
    }
    case "reorder": {
      const items = question.items ?? [];
      const parsed = z.array(text).safeParse(value);
      return parsed.success && isSameSet(parsed.data, items) ? { value: parsed.data } : null;
    }
    case "range":
    case "typeanswer": {
      const parsed = text.safeParse(typeof value === "string" ? value.trim() : value);
      return parsed.success && parsed.data ? { value: parsed.data } : null;
    }
    case "music": {
      // [song, artist] as typed; the part not asked is "". At least one part must be filled in.
      const parsed = z.array(z.string()).length(2).safeParse(value);
      if (!parsed.success) return null;
      const [song, artist] = parsed.data.map((part) => part.trim());
      const parts = z.tuple([text, text]).safeParse([song, artist]);
      return parts.success && (song || artist) ? { value: parts.data } : null;
    }
    case "info": {
      // Only a check-in can be answered on an info slide, with one of its choices.
      const parsed = text.safeParse(value);
      return parsed.success && question.checkinOptions?.includes(parsed.data) ? { value: parsed.data } : null;
    }
  }
}

const storedText = z.string().max(100);
const storedList = z.array(storedText).max(20);

/**
 * The stored value in the shape its question type expects, or undefined. Players can
 * reach submit_answer directly with any JSON, so the shape isn't trusted here.
 */
function storedValue(payload: unknown, question: Question): SubmittedAnswer {
  const value = z.object({ value: z.unknown() }).safeParse(payload);
  if (!value.success) return undefined;
  const expectsList = question.type === "checkbox" || question.type === "reorder" || question.type === "music";
  const parsed = (expectsList ? storedList : storedText).safeParse(value.data.value);
  return parsed.success ? parsed.data : undefined;
}

/** Marks a stored answer against its question. A malformed answer is marked wrong, never thrown. */
export function markAnswer(payload: unknown, question: Question): { correct: boolean; isCloseMatch: boolean; points: number } {
  try {
    const result = gradeAnswer(storedValue(payload, question), question);
    const correct = result.ok === true;
    return { correct, isCloseMatch: !!result.isCloseMatch, points: result.points ?? (correct ? 1 : 0) };
  } catch {
    return { correct: false, isCloseMatch: false, points: 0 };
  }
}
