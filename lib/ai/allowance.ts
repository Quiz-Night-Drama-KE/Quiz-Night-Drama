import { AI_FEATURE_WEIGHTS } from "./limits";
import { plural } from "@/lib/format/plural";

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

/** What the AI buttons say about the allowance: nothing while plenty is left; a warning when low; a stop when used up. */
export type AllowanceNote = { text: string; isUsedUp: boolean };

export function allowanceNote(used: number, limit: number): AllowanceNote | null {
  const { roundFills, tone } = summarizeAllowance(used, limit);
  if (tone === "danger") return { text: "AI has reached today’s limit. It frees up over the next 24 hours; you can still write questions yourself.", isUsedUp: true };
  if (tone === "warning") {
    if (!roundFills) return { text: "AI is nearly at today’s limit: not enough left to fill a round.", isUsedUp: false };
    return { text: `AI is nearly at today’s limit: enough for about ${plural(roundFills, "more round")}.`, isUsedUp: false };
  }
  return null;
}
