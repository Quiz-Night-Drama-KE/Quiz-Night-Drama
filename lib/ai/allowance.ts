import { AI_FEATURE_WEIGHTS } from "./limits";
import { plural } from "@/lib/format/plural";

export type AllowanceSummary = {
  remaining: number;
  roundFills: number;
  tone: "quiet" | "warning" | "danger";
};

export function summarizeAllowance(used: number, limit: number): AllowanceSummary {
  const remaining = Math.max(0, limit - used);
  const roundFills = Math.floor(remaining / AI_FEATURE_WEIGHTS.fill_round);
  if (remaining === 0) return { remaining, roundFills, tone: "danger" };
  return { remaining, roundFills, tone: limit > 0 && used / limit >= 0.8 ? "warning" : "quiet" };
}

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
