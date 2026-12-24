import { findDuplicate } from "@/lib/import/similarity";

/** A past question that could be reused, with where it came from and when it was last asked. */
export type BankQuestion = {
  id: string;
  /** Null for a library question kept outside any night; those are spread as if from one night. */
  nightId: string | null;
  text: string;
  lastUsedOn: string | null;
  outOfDate?: string | null;
};

export type PickOptions = {
  /** Spread picks so no more than this many come from one past night, unless the round would otherwise come up short. */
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
 * Picks up to `count` questions at random, favouring fresh ones, with no near-duplicates. It spreads
 * them across past nights (`maxPerNight` each) and only goes over that to fill the round.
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
  const perNight = new Map<string | null, number>();
  const texts = [...avoidTexts];
  // First pass spreads the picks across past nights; when that leaves the round short (a small library
  // with few nights), a second pass tops it up from the same nights rather than stopping early.
  for (const isSpreading of [true, false]) {
    for (const question of order) {
      if (chosen.length >= count) break;
      if (chosen.includes(question)) continue;
      if (isSpreading && (perNight.get(question.nightId) ?? 0) >= maxPerNight) continue;
      if (findDuplicate(question.text, texts)) continue;
      chosen.push(question);
      perNight.set(question.nightId, (perNight.get(question.nightId) ?? 0) + 1);
      texts.push(question.text);
    }
  }
  return chosen;
}
