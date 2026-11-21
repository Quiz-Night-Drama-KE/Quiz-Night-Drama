import { z } from "zod";
import {
  datedSchema,
  freshnessRules,
  numberedQuestions,
  type QuestionForAi,
} from "./freshness";

/** How many questions are sorted into topics per AI request. */
export const TOPIC_BATCH = 150;

export const topicTagsSchema = z.object({
  results: z.array(z.object({ n: z.number().int(), topic: z.string() })),
  /** Questions whose answer has probably changed; the rest are timeless. Same request, so no extra AI cost. */
  dated: z.array(datedSchema),
});

/**
 * Asks for a short pub-quiz topic per question, reusing the organization's existing
 * topic names where they fit so the list doesn't fill with near-duplicates. The same request
 * flags questions that may be out of date, so the check costs no extra AI requests.
 */
export function topicPrompt(
  questions: QuestionForAi[],
  existingTopics: string[],
  today: Date = new Date(),
): string {
  const known = existingTopics.length
    ? existingTopics.map((topic) => `- ${topic}`).join("\n")
    : "(none yet)";
  return `Sort these past pub quiz questions into round topics, so a host can find them by topic later.

Rules:
- One topic per question, 1 to 3 words, Title Case, like a quiz round name ("Kenyan Music", "Geography", "Football", "Science", "Film & TV").
- Reuse one of the existing topics below whenever it fits. Only make a new topic when none fits.
- Prefer broad, reusable topics over narrow ones ("Kenyan Music", not "Sauti Sol Songs").

Existing topics:
${known}

${freshnessRules(today)}

Questions:
${numberedQuestions(questions)}

Return a topic result for every question, with n = its number.`;
}

/** Cleans a topic name from the model: trimmed, single spaces, at most 40 characters. */
export function cleanTopic(topic: string): string {
  return topic.replaceAll(/\s+/g, " ").trim().slice(0, 40);
}
