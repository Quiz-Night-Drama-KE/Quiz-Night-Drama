import { findDuplicate } from "@/lib/import/similarity";

export type BankQuestion = {
  id: string;
  nightId: string | null;
  text: string;
  lastUsedOn: string | null;
  outOfDate?: string | null;
};

export type PickOptions = {
  maxPerNight?: number;
  avoidTexts?: string[];
  freshAfterDays?: number;
  today?: Date;
  random?: () => number;
};

const DAY_MS = 864e5;

const OUT_OF_DATE_PENALTY = 4;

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
