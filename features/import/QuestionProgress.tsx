import { CheckCheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Progress } from "@/components/ui/progress";
import { plural } from "./review";
import type { AiReviewProgress } from "./useAiReview";

type QuestionProgressProps = {
  total: number;
  reviewed: number;
  /** Undecided questions with an open issue. */
  needLook: number;
  /** Undecided questions with nothing open, which "Approve all" would approve. */
  cleanCount: number;
  onApproveAll: () => void;
  /** Feedback from the last "Approve all", with undo. */
  bulk: { approved: number[]; needLook: number } | null;
  onUndoApproveAll: () => void;
  /** Questions "Review with AI" would check. */
  reviewableCount: number;
  ai: AiReviewProgress;
  onReviewWithAi: () => void;
  onRetryAi: () => void;
};

/** One line of progress, plus the two bulk actions: approve what's clean, and an AI pass over the rest. */
export function QuestionProgress(props: Readonly<QuestionProgressProps>) {
  const { total, reviewed, needLook, cleanCount, onApproveAll, bulk, onUndoApproveAll, reviewableCount, ai, onReviewWithAi, onRetryAi } = props;
  const isDone = reviewed >= total;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="font-bold tabular-nums">
          {reviewed} of {total} reviewed
          {needLook > 0 && <span className="font-normal text-ink-600">, {needLook} need{needLook === 1 ? "s" : ""} a look</span>}
        </p>
        {!isDone && (
          <div className="flex flex-wrap gap-2">
            {(reviewableCount > 0 || ai.isRunning) && (
              <Button variant="outline" size="sm" disabled={ai.isRunning} onClick={onReviewWithAi}>
                {ai.isRunning ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
                Review with AI
              </Button>
            )}
            <Button variant="outline" size="sm" disabled={!cleanCount || ai.isRunning} onClick={onApproveAll} title={cleanCount ? undefined : "Every question left needs a look first."}>
              <CheckCheckIcon aria-hidden />
              Approve all
            </Button>
          </div>
        )}
      </div>
      <Progress aria-label="Questions reviewed" value={reviewed} max={Math.max(total, 1)} />
      <div role="status" className="min-h-0 text-sm text-ink-700 empty:hidden">
        {ai.isRunning ? (
          <span className="tabular-nums">
            AI is checking {plural(ai.total, "question")}: {ai.checked} done…
          </span>
        ) : bulk ? (
          <span>
            {bulk.approved.length} approved.{bulk.needLook > 0 && ` ${bulk.needLook} need${bulk.needLook === 1 ? "s" : ""} a look.`}{" "}
            <Button variant="link" size="sm" onClick={onUndoApproveAll}>
              Undo
            </Button>
          </span>
        ) : ai.total > 0 && !ai.failed.length ? (
          <span>AI checked {plural(ai.total, "question")}. Its findings are on each one; nothing was approved.</span>
        ) : null}
      </div>
      {!ai.isRunning && ai.failed.length > 0 && (
        <Notice
          tone="warning"
          action={
            <Button variant="outline" size="sm" onClick={onRetryAi}>
              Try again
            </Button>
          }
        >
          AI couldn’t check {plural(ai.failed.length, "question")}. {ai.error || "It skipped them."} You can still review them yourself.
        </Notice>
      )}
    </div>
  );
}
