import { isMixedTopic } from "@/lib/bank/filters";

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

export function roundWithTopic(topic: string, roundTopics: string[]): number | null {
  if (isMixedTopic(topic)) return null;
  const key = topic.trim().toLowerCase();
  const index = roundTopics.findIndex((existing) => existing.trim().toLowerCase() === key);
  return index === -1 ? null : index + 1;
}
