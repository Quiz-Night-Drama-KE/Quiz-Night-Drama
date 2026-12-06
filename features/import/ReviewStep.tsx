"use client";

import { useMemo, useState } from "react";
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
import { AiFailure } from "./AiFailure";
import { decisionFor, effectiveItems, isLeftOutByDefault, plural, type Review, type SetReview } from "./review";
import { quizBlocker, withEditedDraft } from "./reviewEdits";
import { StageHeading, Steps } from "./Steps";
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
  const { error, notice, isPending, fixingIndex, aiFixFor, decide, aiFixAndApprove, approveAll, applyAiFix, runImport } = useReviewActions({ review, setReview, attention, approved, onImported: () => {
    onImported();
    setStage("done");
  } });
  // "Review all with AI": one job, watched as a checklist, after which every question is filled in.
  const aiReview = useAiReview(review, setReview);
  const leftOut = items.filter((candidate) => decisionFor(candidate, review.decisions) !== "approve");
  const ai = aiReview.progress;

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

  // While AI works, only its checklist shows: nothing to decide until every question is done.
  if (stage === "review" && ai.isRunning) {
    return (
      <>
        <StageHeading title="Review with AI" step={3} />
        <AiReviewRunning steps={ai.steps} />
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
        <p className="text-ink-700">{ai.hasRun ? "AI checked every question. They all look ready." : "Every question looks ready. AI can check them for out-of-date or wrong answers first."}</p>
        <AiFailure ai={ai} onRetry={aiReview.start} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          {!ai.hasRun && (
            <Button variant="outline" onClick={aiReview.start}>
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
            ai={ai}
            onReviewWithAi={aiReview.start}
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
        <AiFailure ai={ai} onRetry={aiReview.start} />
        {notice && <Notice tone="warning">{notice}</Notice>}
        <FormMessage>{error}</FormMessage>
        <DialogFooter>
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          {/* Approving is moving on: every question with nothing open is approved on the way to Import. */}
          <Button
            onClick={() => {
              if (!isAllDecided) approveAll();
              setStage("import");
            }}
            disabled={!isAllDecided && cleanCount < undecided}
          >
            {isAllDecided ? "Continue" : cleanCount < undecided ? `${plural(undecided - cleanCount, "question")} to check` : `Approve ${cleanCount} and continue`}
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
