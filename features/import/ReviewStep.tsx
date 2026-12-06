"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/notice";
import { useConfirmDiscard } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { ImportCard } from "./ImportCard";
import { ImportedSummary } from "./ImportedSummary";
import { LeftOutList } from "./ImportSummary";
import { QuestionProgress } from "./QuestionProgress";
import { QuizDetails } from "./QuizDetails";
import { FreshnessFailure } from "./FreshnessFailure";
import { FreshnessProgress } from "./FreshnessProgress";
import { decisionFor, effectiveItems, isLeftOutByDefault, plural, type Review, type SetReview } from "./review";
import { quizBlocker, withEditedDraft } from "./reviewEdits";
import { StageHeading, Steps } from "./Steps";
import { useFreshnessCheck } from "./useFreshnessCheck";
import { useReviewActions } from "./useReviewActions";
import { useAiReview } from "./useAiReview";
import { cleanUndecided, itemIssues, undecidedItems } from "./issues";
import { AiReviewRunning } from "./AiReviewRunning";

type ReviewStepProps = { review: Review; setReview: SetReview; onRestart: () => void; onImported: () => void; onClose: () => void };

type Stage = "details" | "review" | "import" | "done";

/**
 * Steps 2–4, one job per screen: confirm the quiz title and date, review the questions (with
 * "Review all with AI": an out-of-date check, then AI fixes), then import.
 */
export function ReviewStep({ review, setReview, onRestart, onImported, onClose }: Readonly<ReviewStepProps>) {
  const [stage, setStage] = useState<Stage>("details");
  const items = useMemo(() => effectiveItems(review), [review]);
  const attention = items.filter((item) => item.status !== "ready");
  const undecided = attention.filter((item) => !decisionFor(item, review.decisions)).length;
  const approved = items.filter((item) => decisionFor(item, review.decisions) === "approve");
  const position = Math.min(review.current, Math.max(0, attention.length - 1));
  const item = attention[position];
  const blocker = quizBlocker(review);
  const confirmDiscard = useConfirmDiscard();
  // "Review all with AI" first checks every question for out-of-date answers, then reviews the ones to look at.
  const [hasStartedAi, setHasStartedAi] = useState(false);
  const hasStartedAiReview = useRef(false);
  const freshnessCheck = useFreshnessCheck(review, setReview, hasStartedAi);
  const { error, notice, isPending, fixingIndex, bulk, aiFixFor, decide, aiFixAndApprove, approveAll, undoApproveAll, applyAiFix, runImport } = useReviewActions({ review, setReview, attention, approved, onImported: () => {
    onImported();
    setStage("done");
  } });
  const aiReview = useAiReview(review, setReview, attention);
  const leftOut = items.filter((candidate) => decisionFor(candidate, review.decisions) !== "approve");
  const startAiReview = () => setHasStartedAi(true);
  const aiPhase = !hasStartedAi ? "idle" : freshnessCheck.isChecking ? "freshness" : "review";
  useEffect(() => {
    if (aiPhase !== "review" || hasStartedAiReview.current) return;
    // Out-of-date questions have moved to review: now AI reviews and fixes them all.
    hasStartedAiReview.current = true;
    aiReview.start();
    // Runs once, when the out-of-date check finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiPhase]);
  const isAiWorking = aiPhase === "freshness" || aiReview.progress.isRunning;

  const chooseAnotherFile = (
    <Button variant="outline" onClick={async () => (await confirmDiscard()) && onRestart()}>
      Choose another file
    </Button>
  );

  if (stage === "done") {
    return <ImportedSummary title={review.title} importedCount={approved.length} leftOut={leftOut} onClose={onClose} />;
  }

  if (stage === "details") {
    return (
      <>
        <StageHeading title="Quiz details" step={2} />
        <QuizDetails review={review} setReview={setReview} questionCount={items.length} />
        {!items.length && <Notice tone="warning">No questions were found in this sheet. Check the column matches above.</Notice>}
        <DialogFooter>
          {chooseAnotherFile}
          <Button
            onClick={() => setStage("review")}
            disabled={!items.length || !!blocker}
            title={blocker || undefined}
          >
            Continue
          </Button>
        </DialogFooter>
      </>
    );
  }

  // While AI works, only its progress shows: first the out-of-date check, then the review.
  if (stage === "review" && isAiWorking) {
    return (
      <>
        <StageHeading title="Review with AI" step={3} />
        {aiPhase === "freshness" ? (
          <FreshnessProgress checked={freshnessCheck.checked} total={freshnessCheck.total} />
        ) : (
          <AiReviewRunning checked={aiReview.progress.checked} total={aiReview.progress.total} />
        )}
        <DialogFooter>
          <Button disabled>Reviewing…</Button>
        </DialogFooter>
      </>
    );
  }

  // Nothing needs a look (yet): offer the AI review, or carry on.
  if (stage === "review" && !item) {
    return (
      <>
        <StageHeading title={`Review ${plural(items.length, "question")}`} step={3} />
        <p className="text-ink-700">{aiPhase === "idle" ? "Every question looks ready. AI can check them for out-of-date or wrong answers first." : "Every question looks ready."}</p>
        <FreshnessFailure failedCount={freshnessCheck.failedCount} total={freshnessCheck.total} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          {aiPhase === "idle" && (
            <Button variant="outline" onClick={startAiReview}>
              <SparklesIcon aria-hidden />
              Review all with AI
            </Button>
          )}
          <Button onClick={() => setStage("import")}>Continue</Button>
        </DialogFooter>
      </>
    );
  }

  if (stage === "review" && item) {
    const needLook = undecidedItems(attention, review).filter((candidate) => itemIssues(candidate, review).length > 0).length;
    const isAllDecided = undecided === 0;
    const autoItems = attention.filter((candidate) => isLeftOutByDefault(candidate, review.decisions));
    const autoLeftOut = { duplicates: autoItems.filter((candidate) => candidate.status === "duplicate").length, missing: autoItems.filter((candidate) => candidate.status === "missing").length };
    const cleanCount = cleanUndecided(attention, review).length;
    return (
      <>
        <StageHeading title={`Review ${plural(attention.length, "question")}`} step={3} />
        <section aria-label="Questions" className="grid gap-4">
          <QuestionProgress
            total={attention.length - autoItems.length}
            reviewed={attention.length - autoItems.length - undecided}
            autoLeftOut={autoLeftOut}
            needLook={needLook}
            bulk={bulk}
            onUndoApproveAll={undoApproveAll}
            reviewableCount={aiPhase === "idle" ? items.length : aiReview.reviewableCount}
            ai={aiReview.progress}
            onReviewWithAi={aiPhase === "idle" ? startAiReview : aiReview.start}
            onRetryAi={aiReview.retry}
          />
          <ImportCard
            key={item.index}
            item={item}
            position={position}
            total={attention.length}
            decision={decisionFor(item, review.decisions)}
            isLeftOutByDefault={isLeftOutByDefault(item, review.decisions)}
            issues={itemIssues(item, review)}
            isAiChecked={review.aiReview[item.index]?.findings.length === 0}
            onMove={(step) => setReview((current) => ({ ...current, current: position + step }))}
            aiChange={review.aiFilled[item.index]}
            aiSource={review.aiSources[item.index]}
            aiFix={aiFixFor(item)}
            isAiFixing={fixingIndex === item.index}
            onAiFixAndApprove={() => void aiFixAndApprove(item)}
            onEdit={(draft) => setReview((current) => withEditedDraft(current, item.index, draft))}
            onDecide={(decision) => decide(item, decision)}
            onApplyFix={(finding) => applyAiFix(item, finding)}
          />
        </section>
        <FreshnessFailure failedCount={freshnessCheck.failedCount} total={freshnessCheck.total} />
        {notice && <Notice tone="warning">{notice}</Notice>}
        <FormMessage>{error}</FormMessage>
        <DialogFooter>
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          {!isAllDecided && cleanCount > 0 && (
            <Button variant="outline" onClick={approveAll}>
              Approve all ({cleanCount})
            </Button>
          )}
          <Button variant={isAllDecided ? "default" : "outline"} onClick={() => setStage("import")} disabled={!isAllDecided}>
            {isAllDecided ? "Continue" : `${undecided} left to review`}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <div className="grid gap-2.5">
        <DialogTitle>{approved.length ? `Import ${plural(approved.length, "question")}` : "Nothing to import"}</DialogTitle>
        <Steps step={4} />
      </div>
      {/* One calm sentence, then the left-out questions behind a link. */}
      <div className="grid gap-1">
        <p className="text-ink-700">
          {approved.length ? <>They go into “{review.title}”.{leftOut.length > 0 && ` ${leftOut.length} left out.`}</> : "Every question is left out. Go back and keep the ones you want."}
        </p>
        <LeftOutList leftOut={leftOut} />
      </div>
      <FreshnessFailure failedCount={freshnessCheck.failedCount} total={freshnessCheck.total} />
      <FormMessage>{error}</FormMessage>
      <DialogFooter>
        <Button variant="outline" onClick={() => setStage("review")}>
          Back
        </Button>
        <Button onClick={runImport} disabled={!approved.length || undecided > 0 || !!blocker || isPending}>
          {isPending ? "Importing…" : `Import ${plural(approved.length, "question")}`}
        </Button>
      </DialogFooter>
    </>
  );
}
