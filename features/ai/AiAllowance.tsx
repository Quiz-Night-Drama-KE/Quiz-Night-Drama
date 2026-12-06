import { SparklesIcon } from "@/components/icons";
import { summarizeAllowance } from "@/lib/ai/allowance";
import { AI_FEATURE_WEIGHTS } from "@/lib/ai/limits";
import { aiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";
import { cn } from "@/lib/utils";

const COSTS = `Filling a round uses ${AI_FEATURE_WEIGHTS.fill_round}, checking answers ${AI_FEATURE_WEIGHTS.check_answers}, other help ${AI_FEATURE_WEIGHTS.editor_help}.`;

/** Today's AI allowance for the organization: always a quiet line, coloured when it's running low. */
export async function AiAllowance() {
  const host = await getHost();
  const allowance = host ? await aiAllowance(host) : null;
  if (!allowance) return null;
  const { remaining, roundFills, tone } = summarizeAllowance(allowance.used, allowance.limit);

  // A quiet line, never a banner: amber when running low, red when used up.
  const message =
    tone === "danger"
      ? "Today’s AI allowance is used up. It frees up over the next 24 hours; you can keep writing questions by hand."
      : tone === "warning"
        ? `AI allowance running low: ${remaining} of ${allowance.limit} left today, about ${roundFills} more round${roundFills === 1 ? "" : "s"}.`
        : `AI allowance: ${remaining} of ${allowance.limit} left today`;
  return (
    <p className={cn("mt-2 flex items-center gap-1.5 text-sm text-ink-600", tone === "warning" && "text-warning", tone === "danger" && "text-danger")} title={COSTS}>
      <SparklesIcon aria-hidden className="size-4 shrink-0" />
      {message}
    </p>
  );
}
