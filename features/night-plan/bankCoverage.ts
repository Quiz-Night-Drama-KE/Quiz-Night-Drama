import type { BankOverview } from "@/features/question-bank/types";
import { isMixedTopic } from "@/lib/bank/filters";

/**
 * How many questions in the organization's database could go in a round on this topic (any topic for
 * a mixed round), leaving out the questions already in this night: they're not there to be picked.
 */
export function bankCountFor(topic: string, overview: Pick<BankOverview, "topics" | "untagged">, nightTopics: (string | null)[] = []): number {
  const key = topic.trim().toLowerCase();
  const isMixed = isMixedTopic(topic);
  const total = isMixed
    ? overview.topics.reduce((sum, entry) => sum + entry.count, overview.untagged)
    : (overview.topics.find((entry) => entry.name.trim().toLowerCase() === key)?.count ?? 0);
  const inThisNight = isMixed ? nightTopics.length : nightTopics.filter((entry) => entry?.trim().toLowerCase() === key).length;
  return Math.max(0, total - inThisNight);
}

/** A nudge towards AI when the database can't fill what's left of a round; null when it has enough. */
export function bankShortfallHint(topic: string, bankCount: number, left: number): string | null {
  if (left <= 0 || bankCount >= left) return null;
  const what = isMixedTopic(topic) ? "questions" : `${topic} questions`;
  if (bankCount === 0) return `Your database has no ${what} yet, so fill the gaps with AI or add your own.`;
  return `Your database has only ${bankCount} ${what}, fewer than the ${left} this round still needs. Pick those, then fill the gaps with AI.`;
}
