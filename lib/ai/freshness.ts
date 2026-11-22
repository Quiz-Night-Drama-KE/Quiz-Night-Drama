import { z } from "zod";

/** How many questions are checked for staleness per AI request in the backfill. */
export const FRESHNESS_BATCH = 150;

/** A past question sent to AI: its text, its answer as the host sees it, and the year it was asked, if known. */
export type QuestionForAi = {
  text: string;
  answer: string;
  year: string | null;
};

/** A question whose answer has probably changed. "" means no rewording was possible / the answer stays the same. */
export const datedSchema = z.object({
  n: z.number().int(),
  reason: z.string(),
  rewrite_question: z.string(),
  rewrite_answer: z.string(),
});

export const freshnessSchema = z.object({ dated: z.array(datedSchema) });

/** A suggested rewording that can't go stale. `answer` is "" when the original answer still fits. */
export type TimelessRewrite = { question: string; answer: string };

/** What AI concluded about one question. */
export type Freshness = {
  isTimeSensitive: boolean;
  reason: string | null;
  rewrite: TimelessRewrite | null;
};

export const timelessRewriteSchema = z.object({
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().max(300),
});

/** Reads a stored timeless_rewrite value, or null if it isn't one. */
export function readTimelessRewrite(value: unknown): TimelessRewrite | null {
  const parsed = timelessRewriteSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The numbered question list, with answers and years, shared by the tagging and freshness prompts. */
export function numberedQuestions(questions: QuestionForAi[]): string {
  return questions
    .map(
      (question, index) =>
        `${index + 1}. ${question.text} | Answer: ${question.answer || "(none)"}${question.year ? ` | Asked: ${question.year}` : ""}`,
    )
    .join("\n");
}

/** The out-of-date rules, shared by the tagging prompt and the backfill prompt. */
export function freshnessRules(today: Date): string {
  return `Out-of-date check (today is ${today.toISOString().slice(0, 10)}):
- List in "dated" only questions whose correct answer has probably changed since they were asked, or is likely to change within a year: current title holders, records, "latest", "current", charts, office holders, ages, populations, "how many so far" counts.
- Do not list questions about fixed facts or past events ("Who won Miss Universe 2019?", "Capital of Kenya?").
- reason: one short plain-English sentence for the quiz host, e.g. "Miss Universe changes every year, so the winner named here may be out of date." At most 200 characters.
- rewrite_question / rewrite_answer: a timeless version pinned to the year the question was asked, keeping the same question style, e.g. "Who won Miss Universe 2019?" / "Zozibini Tunzi". For multiple-choice questions the answer must be one of the original options. Use rewrite_answer "" when the original answer still fits the reworded question. Use "" for both when you are not confident of a correct rewording.
- Never invent facts. Leave questions you can't judge out of "dated".`;
}

/** Asks only which questions are out of date (for questions already sorted into topics). */
export function freshnessPrompt(
  questions: QuestionForAi[],
  today: Date,
): string {
  return `These are past pub quiz questions a host may reuse.

${freshnessRules(today)}

Questions:
${numberedQuestions(questions)}

n = the question's number. Return an empty "dated" list if none are out of date.`;
}

/** Turns the model's "dated" list into a result per question (by index); questions not listed are timeless. */
export function freshnessByIndex(
  count: number,
  dated: z.infer<typeof datedSchema>[],
): Freshness[] {
  const results: Freshness[] = Array.from({ length: count }, () => ({
    isTimeSensitive: false,
    reason: null,
    rewrite: null,
  }));
  for (const entry of dated) {
    const result = results.at(entry.n - 1);
    if (!result || entry.n < 1) continue;
    const question = entry.rewrite_question
      .replaceAll(/\s+/g, " ")
      .trim()
      .slice(0, 500);
    result.isTimeSensitive = true;
    result.reason =
      entry.reason.replaceAll(/\s+/g, " ").trim().slice(0, 300) ||
      "The answer may have changed since this was written.";
    result.rewrite = question
      ? { question, answer: entry.rewrite_answer.trim().slice(0, 300) }
      : null;
  }
  return results;
}

/** The database columns for a freshness result. */
export function freshnessColumns(freshness: Freshness, checkedAt: string) {
  return {
    freshness_checked_at: checkedAt,
    is_time_sensitive: freshness.isTimeSensitive,
    freshness_reason: freshness.reason,
    timeless_rewrite: freshness.rewrite,
  };
}

/** The review step only needs a reason per flagged question; rewrites wait for the library's own check. */
export const staleReasonsSchema = z.object({ dated: z.array(z.object({ n: z.number().int(), reason: z.string() })) });

/**
 * A quick out-of-date check for the import review: reasons only, no rewrites,
 * so the answer is short and comes back fast.
 */
export function staleCheckPrompt(questions: QuestionForAi[], today: Date): string {
  return `These are past pub quiz questions a host is about to import (today is ${today.toISOString().slice(0, 10)}).

List in "dated" only questions whose correct answer has probably changed since they were asked, or is likely to change within a year: current title holders, records, "latest", "current", charts, office holders, ages, populations, "how many so far" counts.
Do not list questions about fixed facts or past events ("Who won Miss Universe 2019?", "Capital of Kenya?"). Leave questions you can't judge out.
reason: one short plain-English sentence for the host, at most 120 characters, e.g. "Miss Universe changes every year, so this winner may be out of date."

Questions:
${numberedQuestions(questions)}

n = the question's number. Return an empty "dated" list if none are out of date.`;
}

/** Splits questions into groups AI can check at the same time (few enough to stay well under the 10-a-minute AI cap): at least `minSize` each, at most `maxGroups` groups. */
export function freshnessGroups<T>(items: T[], minSize = 12, maxGroups = 4): T[][] {
  const size = Math.max(minSize, Math.ceil(items.length / maxGroups));
  const groups: T[][] = [];
  for (let start = 0; start < items.length; start += size) groups.push(items.slice(start, start + size));
  return groups;
}
