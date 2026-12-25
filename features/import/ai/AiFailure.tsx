import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { plural } from "@/lib/format/plural";
import type { AiReviewProgress } from "./useAiReview";

/** After "Review all with AI": what it couldn't do, with Try again (which only redoes the unfinished parts). */
export function AiFailure({ ai, onRetry }: Readonly<{ ai: AiReviewProgress; onRetry: () => void }>) {
  if (ai.isRunning || !ai.failed) return null;
  return (
    <Notice
      tone="warning"
      action={
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      AI couldn’t finish {plural(ai.failed, "question")}. {ai.error} You can still check them yourself.
    </Notice>
  );
}
