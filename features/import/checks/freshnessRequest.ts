import type { questionsToCheckFreshness } from "../review";

type Question = ReturnType<typeof questionsToCheckFreshness>[number];

/** Waits before each retry of a failed group: a busy moment or the per-minute AI cap usually clears. */
const RETRY_DELAYS_MS = [3000, 10000];

/** Asks AI which of these questions may be out of date, retrying twice; null if it keeps failing. */
export async function checkFreshnessGroup(group: Question[]): Promise<(string | null)[] | null> {
  for (const delay of [0, ...RETRY_DELAYS_MS]) {
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    const reasons = await requestGroup(group);
    if (reasons === SIGNED_OUT) return null;
    if (reasons) return reasons;
  }
  return null;
}

/** Retrying can't help once the host is signed out. */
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

