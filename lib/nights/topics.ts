import { isMixedTopic } from "@/lib/bank/filters";

/** Topics suggested when adding a round, alongside topics the host has used before. */
export const PRESET_TOPICS = [
  "General Knowledge",
  "Geography",
  "History",
  "Kenyan Music",
  "Movies & TV",
  "Politics",
  "Pop Culture",
  "Sheng & Swahili",
  "Sports",
  "This Month in Kenya",
];

/**
 * The number of the round that already has this topic (case and spacing ignored), or null. Mixed rounds
 * like "General Knowledge" can repeat: nights often have two.
 */
export function roundWithTopic(topic: string, roundTopics: string[]): number | null {
  if (isMixedTopic(topic)) return null;
  const key = topic.trim().toLowerCase();
  const index = roundTopics.findIndex((existing) => existing.trim().toLowerCase() === key);
  return index === -1 ? null : index + 1;
}
