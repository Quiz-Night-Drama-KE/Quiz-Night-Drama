import { z } from "zod";
import { QUESTION_CATEGORIES } from "@/lib/bank/categories";
import {
  datedSchema,
  freshnessRules,
  numberedQuestions,
  type QuestionForAi,
} from "./freshness";

export const TOPIC_BATCH = 150;

export const topicTagsSchema = z.object({
  results: z.array(z.object({ n: z.number().int(), topic: z.enum(QUESTION_CATEGORIES) })),
  dated: z.array(datedSchema),
});

export function topicPrompt(
  questions: QuestionForAi[],
  today: Date = new Date(),
): string {
  return `Sort these past quiz questions into broad categories, so a host can find them later.

Rules:
- Give every question exactly one category from this list, spelled exactly as written:
${QUESTION_CATEGORIES.map((category) => `  - ${category}`).join("\n")}
- Kenyan and world questions share a category: Kenyan history and Kenyan politics are both "History & Politics"; Kenyan and world music, film, TV and celebrities are all "Entertainment".
- Pick the category the question is really about: "Which county is Lake Turkana in?" is Geography; "Who sang Unbwogable?" is Entertainment.

${freshnessRules(today)}

Questions:
${numberedQuestions(questions)}

Return a category result for every question, with n = its number.`;
}

export function cleanTopic(topic: string): string {
  return topic.replaceAll(/\s+/g, " ").trim().slice(0, 40);
}
