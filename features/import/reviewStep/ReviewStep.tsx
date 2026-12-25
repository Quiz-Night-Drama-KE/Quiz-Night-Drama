"use client";

import { useMemo, useState } from "react";
import { SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialogs/dialog";
import { Notice } from "@/components/ui/feedback/notice";
import { useConfirmDiscard } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { ImportCard } from "./card/ImportCard";
import { ImportedSummary } from "./ImportedSummary";
import { QuestionProgress } from "../ai/QuestionProgress";
import { QuizDetails } from "../upload/QuizDetails";
import { AiFailure } from "../ai/AiFailure";
import { decisionFor, effectiveItems, isLeftOutByDefault, type Review, type SetReview } from "../review";
import { quizBlocker, withEditedDraft } from "../reviewEdits";
import { StageHeading } from "../upload/Steps";
import { useReviewActions } from "./useReviewActions";
import { useAiReview } from "../ai/useAiReview";
import { cleanUndecided, itemIssues, undecidedItems } from "../issues";
import { StepChecklist } from "@/components/ui/feedback/step-checklist";
import { plural } from "@/lib/format/plural";

type ReviewStepProps = { review: Review; setReview: SetReview; onRestart: () => void; onImported: () => void; onClose: () => void };

type Stage = "details" | "review" | "done";

/**
 * Steps 2–3, one job per screen: confirm the quiz title and date, review the questions (with
 * "Review all with AI": an out-of-date check, then AI fixes). Approving imports them.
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
  // Approving is importing: what's approved, plus every undecided question that can be kept.
  const cleanItems = cleanUndecided(attention, review);
  const toImport = [...approved, ...cleanItems];
  const importLabel = isPending ? "Importing…" : toImport.length ? `Approve and import ${plural(toImport.length, "question")}` : "Nothing to import";
  const approveAndImport = () => {
    if (cleanItems.length) approveAll();
    runImport(toImport);
  };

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
        <DialogFooter className="items-center">
          {/* Why Continue is off, in words: phones have no hover to show a tooltip. */}
          {blocker && items.length > 0 && (
            <p id="import-details-blocker" className="me-auto text-sm text-ink-600">
              {blocker}
            </p>
          )}
          {chooseAnotherFile}
          <Button onClick={() => setStage("review")} disabled={!items.length || !!blocker} aria-describedby={blocker ? "import-details-blocker" : undefined}>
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
        <StepChecklist title="AI is reviewing every question" steps={ai.steps} />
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
        <FormMessage>{error}</FormMessage>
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
          <Button onClick={approveAndImport} disabled={!toImport.length || !!blocker || isPending}>
            {importLabel}
          </Button>
        </DialogFooter>
      </>
    );
  }

  if (stage === "review" && item) {
    const needLook = undecidedItems(attention, review).filter((candidate) => itemIssues(candidate, review).length > 0).length;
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
            ai={{
              change: review.aiFilled[item.index],
              source: review.aiSources[item.index],
              fix: aiFixFor(item),
              isFixing: fixingIndex === item.index,
              onFixAndApprove: () => void aiFixAndApprove(item),
            }}
            onEdit={(draft) => setReview((current) => withEditedDraft(current, item.index, draft))}
            onDecide={(decision) => decide(item, decision)}
            onApplyFix={(finding) => applyAiFix(item, finding)}
          />
        </section>
        <AiFailure ai={ai} onRetry={aiReview.start} />
        {notice && <Notice tone="warning">{notice}</Notice>}
        <FormMessage>{error}</FormMessage>
        <DialogFooter className="items-center">
          {/* Approving is importing: every question with an answer goes in; one without holds it up, and says so beside the button. */}
          {cleanCount < undecided && (
            <p id="import-review-blocker" className="me-auto text-sm font-bold text-warning">
              {plural(undecided - cleanCount, "question")} to check first
            </p>
          )}
          <Button variant="outline" onClick={() => setStage("details")}>
            Back
          </Button>
          <Button
            onClick={approveAndImport}
            disabled={cleanCount < undecided || !toImport.length || !!blocker || isPending}
            aria-describedby={cleanCount < undecided ? "import-review-blocker" : undefined}
          >
            {cleanCount < undecided ? "Approve and import" : importLabel}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return null;
}
