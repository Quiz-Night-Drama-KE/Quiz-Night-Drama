import { normalizeAnswer, parseNumber } from "./normalize";
import type { MusicQuestion, Question, SubmittedAnswer } from "./types";

/**
 * ok is null for info slides, which aren't scored. isCloseMatch is kept for answers marked
 * before marking became strict (typos accepted); new answers never set it.
 */
export type GradeResult = {
  ok: boolean | null;
  isCloseMatch?: boolean;
  /** Questions worth more than 1 (music asking for song and artist): points earned, 1 per right part. */
  points?: number;
};

export function gradeAnswer(submitted: SubmittedAnswer, question: Question): GradeResult {
  switch (question.type) {
    case "info":
      return { ok: null };
    case "button":
      return { ok: typeof submitted === "string" && submitted !== "" && submitted === question.answer };
    case "checkbox": {
      // All-or-nothing: the chosen set must equal the correct set exactly.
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

/** A music answer is [song, artist] as typed; each part asked earns 1 point. Right only when every part is. */
function gradeMusic(submitted: SubmittedAnswer, question: MusicQuestion): GradeResult {
  const [song, artist] = Array.isArray(submitted) ? submitted : [submitted, undefined];
  const parts = [
    question.song && gradeTypedAnswer(song, [question.song.answer, ...question.song.alts]),
    question.artist && gradeTypedAnswer(artist, [question.artist.answer, ...question.artist.alts]),
  ].filter((part): part is GradeResult => !!part);
  const points = parts.filter((part) => part.ok).length;
  return { ok: points === parts.length, points, isCloseMatch: parts.some((part) => part.ok && part.isCloseMatch) };
}

/**
 * Strict, as quizzing is: the spelling must match one of the accepted answers. Capitals, spacing,
 * punctuation, accents and a leading "the" are ignored; typos are not ("Nairobbi" is wrong).
 */
function gradeTypedAnswer(submitted: SubmittedAnswer, accepted: string[]): GradeResult {
  const answer = normalizeAnswer(submitted);
  if (!answer) {
    return { ok: false };
  }
  // Normalizing drops punctuation, which would turn "-42" into "42", so a leading minus is compared separately.
  const isNegative = (text: unknown) => /^\s*[-\u2212]\s*\d/.test(String(text ?? ""));
  const submittedNegative = isNegative(submitted);
  const matches = accepted.some((target) => normalizeAnswer(target) === answer && isNegative(target) === submittedNegative);
  if (matches) {
    return { ok: true };
  }
  // A number answer ("3", "47") also accepts the number with words around it: "3 counties", "three".
  const submittedNumber = parseNumber(submitted);
  if (submittedNumber !== null && accepted.some((target) => /^\s*-?[\d,]+(\.\d+)?\s*$/.test(target) && parseNumber(target) === submittedNumber)) {
    return { ok: true };
  }
  return { ok: false };
}
