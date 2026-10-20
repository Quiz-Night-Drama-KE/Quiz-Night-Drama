import { z } from "zod";

/** How many questions are sorted into topics per AI request. */
export const TOPIC_BATCH = 150;

export const topicTagsSchema = z.object({
  results: z.array(z.object({ n: z.number().int(), topic: z.string() })),
});

/**
 * Asks for a short pub-quiz topic per question, reusing the organization's existing
 * topic names where they fit so the list doesn't fill with near-duplicates.
 */
export function topicPrompt(questions: string[], existingTopics: string[]): string {
  const known = existingTopics.length ? existingTopics.map((topic) => `- ${topic}`).join("\n") : "(none yet)";
  const numbered = questions.map((text, index) => `${index + 1}. ${text}`).join("\n");
  return `Sort these past pub quiz questions into round topics, so a host can find them by topic later.

Rules:
- One topic per question, 1 to 3 words, Title Case, like a quiz round name ("Kenyan Music", "Geography", "Football", "Science", "Film & TV").
- Reuse one of the existing topics below whenever it fits. Only make a new topic when none fits.
- Prefer broad, reusable topics over narrow ones ("Kenyan Music", not "Sauti Sol Songs").

Existing topics:
${known}

Questions:
${numbered}

Return a result for every question, with n = its number.`;
}

/** Cleans a topic name from the model: trimmed, single spaces, at most 40 characters. */
export function cleanTopic(topic: string): string {
  return topic.replaceAll(/\s+/g, " ").trim().slice(0, 40);
}
