import { normalizeAnswer, parseNumber } from "@/lib/questions/normalize";
import type { Question } from "@/lib/questions/types";
import { type AiCheck, questionFingerprint } from "./aiCheck";
import { PROMPT_VERSION } from "./prompts";

type CheckerVerdict = { verdict: "ok" | "unsure" | "wrong"; note: string; suggested_answer: string };

/** A suggested answer that fits the question: an existing option for Button, a number for Range. */
export function usableSuggestion(question: Question, suggestion: string): string {
  const value = suggestion.trim();
  if (!value) return "";
  if (question.type === "button") return question.options.find((option) => normalizeAnswer(option) === normalizeAnswer(value)) ?? "";
  if (question.type === "range") return parseNumber(value) === null ? "" : String(parseNumber(value));
  if (question.type === "typeanswer") return value;
  return "";
}

/** What the checker said about one question, or "unsure" when it skipped it. */
export function checkerVerdict(question: Question, verdict: CheckerVerdict | undefined): AiCheck {
  const fingerprint = questionFingerprint(question);
  if (!verdict) return { verdict: "unsure", note: "AI didn’t give a verdict on this one.", suggest: "", by: "checker", promptVersion: PROMPT_VERSION, fingerprint };
  const suggest = verdict.verdict === "wrong" ? usableSuggestion(question, verdict.suggested_answer) : "";
  return { verdict: verdict.verdict, note: verdict.note.trim(), suggest, by: "checker", promptVersion: PROMPT_VERSION, fingerprint };
}

/** The writer's own doubts about a question it wrote, or null when it was confident. */
export function writerCheck(spec: { confidence: "high" | "low"; check: string }): AiCheck | null {
  if (spec.confidence !== "low" && !spec.check.trim()) return null;
  return { verdict: "unsure", note: spec.check.trim() || "AI wasn’t fully confident about this one.", suggest: "", by: "writer", promptVersion: PROMPT_VERSION };
}

/** The question with AI's suggested answer in place, or null when it can't be applied automatically. Range keeps its width. */
export function withSuggestedAnswer(question: Question, suggest: string): Question | null {
  if (question.type === "button") return question.options.includes(suggest) ? { ...question, answer: suggest } : null;
  if (question.type === "typeanswer") return { ...question, answer: suggest };
  if (question.type === "range") {
    const value = Number(suggest);
    const halfWidth = (question.max - question.min) / 2;
    return { ...question, value, min: value - halfWidth, max: value + halfWidth };
  }
  return null;
}
