import { normalizeAnswer, parseNumber } from "./normalize";
import type { MusicQuestion, Question, SubmittedAnswer } from "./types";

export type GradeResult = {
  ok: boolean;
  isCloseMatch?: boolean;
  points?: number;
};

export function gradeAnswer(submitted: SubmittedAnswer, question: Question): GradeResult {
  switch (question.type) {
    case "button":
      return { ok: typeof submitted === "string" && submitted !== "" && submitted === question.answer };
    case "checkbox": {
      const chosen = new Set(Array.isArray(submitted) ? submitted : []);
      return {
        ok: chosen.size === question.answers.length && question.answers.every((answer) => chosen.has(answer)),
      };
    }
    case "reorder":
      return {
        ok:
          Array.isArray(submitted) &&
          submitted.length === question.items.length &&
          submitted.every((item, index) => item === question.items[index]),
      };
    case "range": {
      const number = parseNumber(submitted);
      return { ok: number !== null && number >= question.min && number <= question.max };
    }
    case "typeanswer":
      return gradeTypedAnswer(submitted, [question.answer, ...question.alts]);
    case "music":
      return gradeMusic(submitted, question);
  }
}

function gradeMusic(submitted: SubmittedAnswer, question: MusicQuestion): GradeResult {
  const [song, artist] = Array.isArray(submitted) ? submitted : [submitted, undefined];
  const parts = [
    question.song && gradeTypedAnswer(song, [question.song.answer, ...question.song.alts]),
    question.artist && gradeTypedAnswer(artist, [question.artist.answer, ...question.artist.alts]),
  ].filter((part): part is GradeResult => !!part);
  const points = parts.filter((part) => part.ok).length;
  return { ok: points === parts.length, points, isCloseMatch: parts.some((part) => part.ok && part.isCloseMatch) };
}

function gradeTypedAnswer(submitted: SubmittedAnswer, accepted: string[]): GradeResult {
  const answer = normalizeAnswer(submitted);
  if (!answer) {
    return { ok: false };
  }
  const isNegative = (text: unknown) => /^\s*[-\u2212]\s*\d/.test(String(text ?? ""));
  const submittedNegative = isNegative(submitted);
  const matches = accepted.some((target) => normalizeAnswer(target) === answer && isNegative(target) === submittedNegative);
  if (matches) {
    return { ok: true };
  }
  const submittedNumber = parseNumber(submitted);
  if (submittedNumber !== null && accepted.some((target) => /^\s*-?[\d,]+(\.\d+)?\s*$/.test(target) && parseNumber(target) === submittedNumber)) {
    return { ok: true };
  }
  return { ok: false };
}
