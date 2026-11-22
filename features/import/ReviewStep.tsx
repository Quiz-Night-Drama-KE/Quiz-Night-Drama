"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { useConfirmDiscard } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import type { ImportStatus } from "@/lib/import/items";
import { ImportCard } from "./ImportCard";
import { QuestionProgress } from "./QuestionProgress";
import { QuizDetails } from "./QuizDetails";
import { decisionFor, effectiveItems, plural, type Review, type SetReview } from "./review";
import { Steps } from "./Steps";
import { FreshnessProgress } from "./FreshnessProgress";
import { useFreshnessCheck } from "./useFreshnessCheck";
import { useReviewActions } from "./useReviewActions";

type ReviewStepProps = { review: Review; setReview: SetReview; onRestart: () => void; onImported: () => void };

/** Why the import can't run yet, or "" when the quiz details are complete. */
function quizBlocker(review: Review): string {
  if (!review.date) return "Choose the date this quiz was played.";
  if (!review.title.trim()) return "Add a title for this quiz.";
  return "";
}

/** Step 2: set the quiz details and decide on every question that needs a look. */
export function ReviewStep({ review, setReview, onRestart, onImported }: Readonly<ReviewStepProps>) {
  const items = useMemo(() => effectiveItems(review), [review]);
  const counts: Record<ImportStatus, number> = { ready: 0, review: 0, duplicate: 0, missing: 0 };
  items.forEach((item) => counts[item.status]++);
  const attention = items.filter((item) => item.status !== "ready");
  const undecided = attention.filter((item) => !decisionFor(item, review.decisions)).length;
  const approved = items.filter((item) => decisionFor(item, review.decisions) === "approve");
  const position = Math.min(review.current, Math.max(0, attention.length - 1));
  const item = attention[position];
  const blocker = quizBlocker(review);
  const confirmDiscard = useConfirmDiscard();
  const freshnessCheck = useFreshnessCheck(review, setReview);
  const { error, isFilling, isPending, willFillWithAi, fixingIndex, aiFixFor, decide, aiFixAndApprove, approveRemaining, runImport } = useReviewActions({ review, setReview, attention, approved, onImported });

  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>Approve questions</DialogTitle>
        <Steps step={2} />
      </div>

      <QuizDetails review={review} setReview={setReview} questionCount={items.length} />

      <section aria-label="Questions" className="grid gap-3 border-t border-ink-200 pt-4">
        {freshnessCheck.isChecking && <FreshnessProgress checked={freshnessCheck.checked} total={freshnessCheck.total} />}
        {freshnessCheck.failedCount > 0 && (
          <Notice tone="warning">
            {freshnessCheck.failedCount === freshnessCheck.total
              ? "AI couldn’t check for out-of-date answers."
              : `AI couldn’t check ${plural(freshnessCheck.failedCount, "question")} of ${freshnessCheck.total} for out-of-date answers.`}{" "}
            You can still import; your library will flag them afterwards.
          </Notice>
        )}
        {attention.length && item ? (
          <>
            <QuestionProgress
              attention={attention}
              counts={counts}
              decided={attention.length - undecided}
              undecided={undecided}
              position={position}
              decisions={review.decisions}
              isFilling={isFilling}
              willFillWithAi={willFillWithAi}
              onApproveRemaining={() => void approveRemaining()}
              onJump={(index) => setReview((current) => ({ ...current, current: index }))}
            />
            <ImportCard
              key={item.index}
              item={item}
              position={position}
              total={attention.length}
              decision={decisionFor(item, review.decisions)}
              onMove={(step) => setReview((current) => ({ ...current, current: position + step }))}
              aiChange={review.aiFilled[item.index]}
              aiFix={aiFixFor(item)}
              isAiFixing={fixingIndex === item.index}
              onAiFixAndApprove={() => void aiFixAndApprove(item)}
              onEdit={(draft) =>
                setReview((current) => {
                  // The host changed the answer, so it's theirs now, not AI's.
                  const aiFilled = { ...current.aiFilled };
                  delete aiFilled[item.index];
                  return { ...current, edits: { ...current.edits, [item.index]: draft }, aiFilled };
                })
              }
              onDecide={(decision) => decide(item, decision)}
            />
          </>
        ) : (
          <Notice tone={items.length ? "success" : "warning"}>
            {items.length ? `All ${counts.ready} questions are ready to import.` : "No questions were found in this sheet. Check the column matches above."}
          </Notice>
        )}
      </section>

      <FormMessage>{error}</FormMessage>

      {undecided > 0 && <p className="text-right text-sm text-ink-600">{undecided} to decide</p>}
      <DialogFooter>
        <Button variant="outline" onClick={async () => (await confirmDiscard()) && onRestart()}>
          Choose another file
        </Button>
        <Button onClick={runImport} disabled={!approved.length || undecided > 0 || !!blocker || isPending || freshnessCheck.isChecking} title={blocker || undefined}>
          {isPending ? "Importing…" : freshnessCheck.isChecking ? "Checking questions…" : `Import ${plural(approved.length, "question")}`}
        </Button>
      </DialogFooter>
    </>
  );
}
