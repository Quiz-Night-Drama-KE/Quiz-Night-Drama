import type { BankOverview } from "@/features/question-bank/types";
import { categoryFor } from "@/lib/bank/categories";
import { isMixedTopic } from "@/lib/bank/filters";

/**
 * How many questions in the organization's database could go in a round on this topic (any topic for
 * a mixed round), leaving out the questions already in this night: they're not there to be picked.
 */
export function bankCountFor(topic: string, overview: Pick<BankOverview, "topics" | "untagged">, nightTopics: (string | null)[] = []): number {
  const key = topic.trim().toLowerCase();
  const isMixed = isMixedTopic(topic);
  // A round counts its own topic and its broad category: "Kenyan Music" draws on Entertainment.
  const category = categoryFor(topic)?.toLowerCase();
  const matches = (name: string | null | undefined) => {
    const value = name?.trim().toLowerCase();
    return !!value && (value === key || value === category);
  };
  const total = isMixed
    ? overview.topics.reduce((sum, entry) => sum + entry.count, overview.untagged)
    : overview.topics.filter((entry) => matches(entry.name)).reduce((sum, entry) => sum + entry.count, 0);
  const inThisNight = isMixed ? nightTopics.length : nightTopics.filter(matches).length;
  return Math.max(0, total - inThisNight);
}

/** A nudge towards AI when the database can't fill what's left of a round; null when it has enough. */
export function bankShortfallHint(topic: string, bankCount: number, left: number): string | null {
  if (left <= 0 || bankCount >= left) return null;
  const what = isMixedTopic(topic) ? "questions" : `${topic} questions`;
  if (bankCount === 0) return `Your database has no ${what} yet, so fill the gaps with AI or add your own.`;
  return `Your database has only ${bankCount} ${what}, fewer than the ${left} this round still needs. Pick those, then fill the gaps with AI.`;
}
