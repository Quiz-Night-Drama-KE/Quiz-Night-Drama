import { SparklesIcon } from "@/components/icons";
import { Notice } from "@/components/ui/notice";
import { summarizeAllowance } from "@/lib/ai/allowance";
import { AI_FEATURE_WEIGHTS } from "@/lib/ai/limits";
import { aiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";

const COSTS = `Filling a round uses ${AI_FEATURE_WEIGHTS.fill_round}, checking answers ${AI_FEATURE_WEIGHTS.check_answers}, other help ${AI_FEATURE_WEIGHTS.editor_help}.`;

/** Today's AI allowance for the organization: a quiet line, or a banner when it's running low. */
export async function AiAllowance() {
  const host = await getHost();
  const allowance = host ? await aiAllowance(host) : null;
  if (!allowance) return null;
  const { remaining, roundFills, tone } = summarizeAllowance(allowance.used, allowance.limit);

  if (tone === "danger") {
    return (
      <Notice tone="danger" className="mt-3" title="Today’s AI allowance is used up">
        It frees up gradually over the next 24 hours. You can keep writing questions by hand.
      </Notice>
    );
  }
  if (tone === "warning") {
    return (
      <Notice tone="warning" className="mt-3" title="AI allowance running low">
        {remaining} of {allowance.limit} left today: enough to fill about {roundFills} more round{roundFills === 1 ? "" : "s"}. {COSTS}
      </Notice>
    );
  }
  return (
    <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-600" title={COSTS}>
      <SparklesIcon aria-hidden className="size-4" />
      AI allowance: {remaining} of {allowance.limit} left today
    </p>
  );
}
