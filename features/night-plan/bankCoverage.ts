import type { BankOverview } from "@/features/question-bank/types";
import { isMixedTopic } from "@/lib/bank/filters";

/** How many questions in the organization's database could go in a round on this topic (any topic for a mixed round). */
export function bankCountFor(topic: string, overview: Pick<BankOverview, "topics" | "untagged">): number {
  if (isMixedTopic(topic)) return overview.topics.reduce((total, entry) => total + entry.count, overview.untagged);
  const key = topic.trim().toLowerCase();
  return overview.topics.find((entry) => entry.name.trim().toLowerCase() === key)?.count ?? 0;
}

/** A nudge towards AI when the database can't fill what's left of a round; null when it has enough. */
export function bankShortfallHint(topic: string, bankCount: number, left: number): string | null {
  if (left <= 0 || bankCount >= left) return null;
  const what = isMixedTopic(topic) ? "questions" : `${topic} questions`;
  if (bankCount === 0) return `Your database has no ${what} yet, so fill the gaps with AI or add your own.`;
  return `Your database has only ${bankCount} ${what}, fewer than the ${left} this round still needs. Pick those, then fill the gaps with AI.`;
}
