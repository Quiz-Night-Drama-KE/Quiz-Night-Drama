import { findDuplicate } from "@/lib/import/similarity";

/** A past question that could be reused, with where it came from and when it was last asked. */
export type BankQuestion = {
  id: string;
  nightId: string;
  text: string;
  lastUsedOn: string | null;
  outOfDate?: string | null;
};

export type PickOptions = {
  /** At most this many from any one past night, so a new round never feels like a rerun. */
  maxPerNight?: number;
  /** Questions already chosen or in the night: near-duplicates of these are skipped. */
  avoidTexts?: string[];
  /** Days since last use after which a question counts as fresh. */
  freshAfterDays?: number;
  today?: Date;
  random?: () => number;
};

const DAY_MS = 864e5;

/** Questions AI flagged as possibly out of date are this many times less likely to come up. */
const OUT_OF_DATE_PENALTY = 4;

/** Fresh questions (never used, or not for a while) are three times as likely to come up; out-of-date ones much less. */
function weightOf(
  question: BankQuestion,
  today: Date,
  freshAfterDays: number,
): number {
  const days = question.lastUsedOn
    ? (today.getTime() - Date.parse(question.lastUsedOn)) / DAY_MS
    : Infinity;
  const weight = days >= freshAfterDays ? 3 : 1;
  return question.outOfDate ? weight / OUT_OF_DATE_PENALTY : weight;
}

/**
 * Picks up to `count` questions at random, favouring fresh ones, with no more than
 * `maxPerNight` from any single past night and no near-duplicates.
 */
export function pickQuestions<Q extends BankQuestion>(
  candidates: Q[],
  count: number,
  options: PickOptions = {},
): Q[] {
  const {
    maxPerNight = 3,
    avoidTexts = [],
    freshAfterDays = 180,
    today = new Date(),
    random = Math.random,
  } = options;
  // Weighted shuffle (Efraimidis–Spirakis): sort by random^(1/weight), highest first.
  const order = candidates
    .map((question) => ({
      question,
      key: random() ** (1 / weightOf(question, today, freshAfterDays)),
    }))
    .sort((a, b) => b.key - a.key)
    .map((entry) => entry.question);

  const chosen: Q[] = [];
  const perNight = new Map<string, number>();
  const texts = [...avoidTexts];
  for (const question of order) {
    if (chosen.length >= count) break;
    if ((perNight.get(question.nightId) ?? 0) >= maxPerNight) continue;
    if (findDuplicate(question.text, texts)) continue;
    chosen.push(question);
    perNight.set(question.nightId, (perNight.get(question.nightId) ?? 0) + 1);
    texts.push(question.text);
  }
  return chosen;
}
