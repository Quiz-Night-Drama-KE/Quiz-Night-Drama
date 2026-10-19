import { editDistance, normalizeAnswer, parseNumber } from "./normalize";
import type { Question, SubmittedAnswer } from "./types";

/**
 * ok is null for info slides, which aren't scored. isCloseMatch marks a typed
 * answer accepted despite a typo, so the host can see it while marking.
 */
export type GradeResult = { ok: boolean | null; isCloseMatch?: boolean };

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
  }
}

/**
 * Matches after normalising. Allows 1 typo in answers of 5+ characters and
 * 2 typos in answers of 10+, so "Nairobbi" still counts for "Nairobi".
 */
function gradeTypedAnswer(submitted: SubmittedAnswer, accepted: string[]): GradeResult {
  const answer = normalizeAnswer(submitted);
  if (!answer) {
    return { ok: false };
  }
  const targets = accepted.map(normalizeAnswer).filter(Boolean);
  if (targets.includes(answer)) {
    return { ok: true };
  }
  for (const target of targets) {
    const allowedTypos = target.length >= 10 ? 2 : 1;
    if (target.length >= 5 && editDistance(answer, target) <= allowedTypos) {
      return { ok: true, isCloseMatch: true };
    }
  }
  return { ok: false };
}
