import type { QuestionDraft } from "@/lib/questions/types";
import type { Review } from "./review";

export function quizBlocker(review: Review): string {
  if (!review.date) return "Choose the date this quiz was played.";
  if (!review.title.trim()) return "Add a title for this quiz.";
  return "";
}

export function withEditedDraft(review: Review, index: number, draft: QuestionDraft): Review {
  const aiFilled = { ...review.aiFilled };
  delete aiFilled[index];
  const aiSources = { ...review.aiSources };
  delete aiSources[index];
  return { ...review, edits: { ...review.edits, [index]: draft }, aiFilled, aiSources };
}
