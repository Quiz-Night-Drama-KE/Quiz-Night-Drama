"use client";

import { useMemo, useState } from "react";
import { CheckIcon, XIcon } from "@/components/icons";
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

type Stage = "details" | "review" | "import";

/**
 * Steps 2–4, one job per screen: confirm the quiz details while AI checks the questions,
 * decide on the questions that need a look, then import.
 */
export function ReviewStep({ review, setReview, onRestart, onImported }: Readonly<ReviewStepProps>) {
  const [stage, setStage] = useState<Stage>("details");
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
  const { error, notice, isFilling, isPending, willFillWithAi, fixingIndex, aiFixFor, decide, aiFixAndApprove, approveRemaining, runImport } = useReviewActions({ review, setReview, attention, approved, onImported });

  const chooseAnotherFile = (
    <Button variant="outline" onClick={async () => (await confirmDiscard()) && onRestart()}>
      Choose another file
    </Button>
  );

  if (stage === "details") {
    return (
      <>
        <StageHeading title="Quiz details" step={2} />
        <QuizDetails review={review} setReview={setReview} questionCount={items.length} />
        {freshnessCheck.isChecking && <FreshnessProgress checked={freshnessCheck.checked} total={freshnessCheck.total} />}
        <FreshnessFailure failedCount={freshnessCheck.failedCount} total={freshnessCheck.total} />
        {!items.length && <Notice tone="warning">No questions were found in this sheet. Check the column matches above.</Notice>}
        <DialogFooter>
          {chooseAnotherFile}
          <Button
            onClick={() => setStage(attention.length ? "review" : "import")}
            disabled={!items.length || !!blocker || freshnessCheck.isChecking}
            title={blocker || undefined}
          >
            {freshnessCheck.isChecking ? "Checking questions…" : "Continue"}
          </Button>
        </DialogFooter>
      </>
    );
  }

  if (stage === "review" && item) {
    return (
      <>
        <StageHeading title={`Review ${plural(attention.length, "question")}`} step={3} />
        <section aria-label="Questions" className="grid gap-3">
          <QuestionProgress
            attention={attention}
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
            aiSource={review.aiSources[item.index]}
            aiFix={aiFixFor(item)}
            isAiFixing={fixingIndex === item.index}
            onAiFixAndApprove={() => void aiFixAndApprove(item)}
            onEdit={(draft) =>
              setReview((current) => {
                // The host changed the answer, so it's theirs now, not AI's.
                const aiFilled = { ...current.aiFilled };
                delete aiFilled[item.index];
                const aiSources = { ...current.aiSources };
                delete aiSources[item.index];
                return { ...current, edits: { ...current.edits, [item.index]: draft }, aiFilled, aiSources };
              })
            }
            onDecide={(decision) => decide(item, decision)}
          />
        </section>
        {notice && <Notice tone="warning">{notice}</Notice>}
        <FormMessage>{error}</FormMessage>
        <DialogFooter>
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          <Button onClick={() => setStage("import")} disabled={undecided > 0}>
            {undecided > 0 ? `${undecided} to decide` : "Continue"}
          </Button>
        </DialogFooter>
      </>
    );
  }

  const rejected = items.length - approved.length;
  const reviewedApproved = approved.filter((candidate) => candidate.status !== "ready").length;
  return (
    <>
      <StageHeading title="Import" step={4} />
      <section aria-label="Summary" className="grid gap-3 rounded-lg border border-ink-200 bg-ink-50 p-4">
        <p className="font-display text-lg leading-tight font-extrabold">
          {plural(approved.length, "question")} will be added to “{review.title}”
        </p>
        <ul className="grid gap-1.5 text-ink-700">
          <li className="flex items-center gap-2">
            <CheckIcon aria-hidden className="size-4 text-success" />
            {counts.ready} ready as they were
          </li>
          {reviewedApproved > 0 && (
            <li className="flex items-center gap-2">
              <CheckIcon aria-hidden className="size-4 text-success" />
              {reviewedApproved} approved after review
            </li>
          )}
          {rejected > 0 && (
            <li className="flex items-center gap-2">
              <XIcon aria-hidden className="size-4 text-ink-600" />
              {rejected} left out
            </li>
          )}
        </ul>
      </section>
      <FreshnessFailure failedCount={freshnessCheck.failedCount} total={freshnessCheck.total} />
      <FormMessage>{error}</FormMessage>
      <DialogFooter>
        <Button variant="outline" onClick={() => setStage(attention.length ? "review" : "details")}>
          Back
        </Button>
        <Button onClick={runImport} disabled={!approved.length || undecided > 0 || !!blocker || isPending}>
          {isPending ? "Importing…" : `Import ${plural(approved.length, "question")}`}
        </Button>
      </DialogFooter>
    </>
  );
}

function StageHeading({ title, step }: Readonly<{ title: string; step: 2 | 3 | 4 }>) {
  return (
    <div className="grid gap-2.5">
      <DialogTitle>{title}</DialogTitle>
      <Steps step={step} />
    </div>
  );
}

function FreshnessFailure({ failedCount, total }: Readonly<{ failedCount: number; total: number }>) {
  if (!failedCount) return null;
  return (
    <Notice tone="warning">
      {failedCount === total
        ? "AI couldn’t check for out-of-date answers."
        : `AI couldn’t check ${plural(failedCount, "question")} of ${total} for out-of-date answers.`}{" "}
      You can still import; your library will flag them afterwards.
    </Notice>
  );
}
