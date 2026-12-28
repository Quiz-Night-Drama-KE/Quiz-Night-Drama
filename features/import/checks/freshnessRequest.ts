import type { questionsToCheckFreshness } from "../review";

type Question = ReturnType<typeof questionsToCheckFreshness>[number];

const RETRY_DELAYS_MS = [3000, 10000];

export async function checkFreshnessGroup(group: Question[]): Promise<(string | null)[] | null> {
  for (const delay of [0, ...RETRY_DELAYS_MS]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    const reasons = await requestGroup(group);
    if (reasons === SIGNED_OUT) return null;
    if (reasons) return reasons;
  }
  return null;
}

const SIGNED_OUT = "signed_out";

async function requestGroup(group: Question[]): Promise<(string | null)[] | typeof SIGNED_OUT | null> {
  try {
    const response = await fetch("/api/import/freshness", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(group) });
    if (response.status === 401) return SIGNED_OUT;
    const result = (await response.json()) as { reasons?: (string | null)[] };
    return result.reasons ?? null;
  } catch {
    return null;
  }
}

