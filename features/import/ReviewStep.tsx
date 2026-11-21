"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { useConfirmDiscard } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import type { ImportStatus } from "@/lib/import/items";
import { ImportCard } from "./ImportCard";
import { QuestionProgress } from "./QuestionProgress";
import { QuizDetails } from "./QuizDetails";
import { decisionFor, effectiveItems, plural, type Review, type SetReview } from "./review";
import { Steps } from "./Steps";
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
  const { error, isFilling, isPending, decide, approveRemaining, runImport } = useReviewActions({ review, setReview, attention, approved, onImported });

  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>Approve questions</DialogTitle>
        <Steps step={2} />
      </div>

      <QuizDetails review={review} setReview={setReview} questionCount={items.length} />

      <section aria-label="Questions" className="grid gap-3 border-t border-ink-200 pt-4">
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
              isAiFilled={!!review.aiFilled[item.index]}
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
          <p className="rounded-md bg-success-bg px-3.5 py-2.5 text-success">
            {items.length ? `All ${counts.ready} questions are ready to import.` : "No questions were found in this sheet. Check the column matches above."}
          </p>
        )}
      </section>

      <FormMessage>{error}</FormMessage>

      <DialogFooter>
        <Button variant="outline" onClick={async () => (await confirmDiscard()) && onRestart()}>
          Choose another file
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          {undecided > 0 && <span className="text-sm text-ink-600">{undecided} to decide</span>}
          <Button onClick={runImport} disabled={!approved.length || undecided > 0 || !!blocker || isPending} title={blocker || undefined}>
            {isPending ? "Importing…" : `Import ${plural(approved.length, "question")}`}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
