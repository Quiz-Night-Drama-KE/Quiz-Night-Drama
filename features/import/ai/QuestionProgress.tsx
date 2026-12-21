import { SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { Progress } from "@/components/ui/feedback/progress";
import type { AiReviewProgress } from "./useAiReview";

type QuestionProgressProps = {
  /** Questions that need the host: everything except those left out automatically. */
  total: number;
  reviewed: number;
  /** Questions left out by default, which the host hasn't touched. */
  autoLeftOut?: { duplicates: number; missing: number };
  /** Undecided questions with an open issue. */
  needLook: number;
  ai: AiReviewProgress;
  onReviewWithAi: () => void;
};

/** Progress and "Review all with AI" until it has run; then only a line saying it's done. */
export function QuestionProgress(props: Readonly<QuestionProgressProps>) {
  const { total, reviewed, autoLeftOut = { duplicates: 0, missing: 0 }, needLook, ai, onReviewWithAi } = props;
  const isDone = reviewed >= total;
  const autoCount = autoLeftOut.duplicates + autoLeftOut.missing;
  const autoReasons = [
    autoLeftOut.duplicates > 0 && `${autoLeftOut.duplicates} already in your library`,
    autoLeftOut.missing > 0 && `${autoLeftOut.missing} with no answer`,
  ].filter(Boolean);
  const isAllAuto = total === 0 && autoCount > 0;
  // After the AI review, a "reviewed" count and bar read as if AI were still going: just say it's done.
  if (ai.hasRun && !ai.isRunning && !ai.error) {
    return (
      <Notice role="status" tone="success">
        <p>AI reviewed every question and filled in the answers. Check them, then approve and continue.</p>
        {autoCount > 0 && <p className="text-sm text-ink-600">{autoReasons.join(", ")}, left out automatically.</p>}
      </Notice>
    );
  }
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        {isAllAuto ? (
          <p className="font-bold">
            {autoReasons.join(", ")}, left out. <span className="font-normal text-ink-700">Keep any you want.</span>
          </p>
        ) : (
          <p className="font-bold tabular-nums">
            {reviewed} of {total} reviewed
            {needLook > 0 && <span className="font-normal text-ink-600">, {needLook} need{needLook === 1 ? "s" : ""} a look</span>}
            {autoCount > 0 && <span className="font-normal text-ink-600">. {autoReasons.join(", ")}, left out automatically.</span>}
          </p>
        )}
        {!isDone && !ai.hasRun && (
          <Button variant="outline" size="sm" onClick={onReviewWithAi}>
            <SparklesIcon aria-hidden />
            Review all with AI
          </Button>
        )}
      </div>
      {!isAllAuto && <Progress aria-label="Questions reviewed" value={reviewed} max={Math.max(total, 1)} />}
    </div>
  );
}
