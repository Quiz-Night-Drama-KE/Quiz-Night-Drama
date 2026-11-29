import type { QuestionDraft } from "@/lib/questions/types";
import type { Review } from "./review";

/** Why the import can't run yet, or "" when the quiz details are complete. */
export function quizBlocker(review: Review): string {
  if (!review.date) return "Choose the date this quiz was played.";
  if (!review.title.trim()) return "Add a title for this quiz.";
  return "";
}

/** The review with one question's draft replaced by the host's edit. */
export function withEditedDraft(review: Review, index: number, draft: QuestionDraft): Review {
  // The host changed the answer, so it's theirs now, not AI's.
  const aiFilled = { ...review.aiFilled };
  delete aiFilled[index];
  const aiSources = { ...review.aiSources };
  delete aiSources[index];
  return { ...review, edits: { ...review.edits, [index]: draft }, aiFilled, aiSources };
}
