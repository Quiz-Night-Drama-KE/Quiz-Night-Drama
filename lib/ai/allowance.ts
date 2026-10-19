import { AI_FEATURE_WEIGHTS } from "./limits";

export type AllowanceSummary = {
  remaining: number;
  /** How many more rounds AI could fill with what's left. */
  roundFills: number;
  tone: "quiet" | "warning" | "danger";
};

/** How much of today's AI allowance is left, and whether to warn about it (from 80% used). */
export function summarizeAllowance(used: number, limit: number): AllowanceSummary {
  const remaining = Math.max(0, limit - used);
  const roundFills = Math.floor(remaining / AI_FEATURE_WEIGHTS.fill_round);
  if (remaining === 0) return { remaining, roundFills, tone: "danger" };
  return { remaining, roundFills, tone: limit > 0 && used / limit >= 0.8 ? "warning" : "quiet" };
}
