import type { Question } from "@/lib/questions/types";
import type { AiCheck } from "./aiCheck";
import { PROMPT_VERSION } from "./prompts";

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
