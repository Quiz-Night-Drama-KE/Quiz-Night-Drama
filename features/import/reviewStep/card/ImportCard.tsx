import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { AiChangeNote, AiFixButton, type ImportCardAi } from "@/features/import/ai/AiFixPanel";
import { AnswerPanel } from "./AnswerPanel";
import type { Issue } from "@/features/import/issues";
import type { Decision } from "@/features/import/review";
import { ImportCardHeader } from "./ImportCardHeader";
import { ImportCardIssues } from "./ImportCardIssues";
import { useImportShortcuts } from "./useImportShortcuts";

type ImportCardProps = {
  item: ImportItem;
  position: number;
  total: number;
  decision: Decision | undefined;
  /** Left out automatically (not by the host): no chip, its issue line says why. */
  isLeftOutByDefault?: boolean;
  /** What's open on this question: shown as quiet lines under it. */
  issues: Issue[];
  /** AI reviewed it and found nothing. */
  isAiChecked: boolean;
  onMove: (step: number) => void;
  onEdit: (draft: QuestionDraft) => void;
  onDecide: (decision: Decision) => void;
  onApplyFix: (position: number) => void;
  ai?: ImportCardAi;
};

/** One question to review: its text, anything open on it, its answer, and keep or leave out. */
export function ImportCard(props: Readonly<ImportCardProps>) {
  const {
    item,
    position,
    total,
    decision,
    isLeftOutByDefault = false,
    issues,
    isAiChecked,
    onMove,
    onEdit,
    onDecide,
    onApplyFix,
    ai = {},
  } = props;
  const { change: aiChange, source: aiSource, fix: aiFix, isFixing: isAiFixing = false, onFixAndApprove } = ai;
  const { draft } = item;
  const hasAnswerField = !!draft.text && draft.type !== "info";

  // An answer problem (none chosen, or one that doesn't fit) isn't spelled out: Keep is simply disabled until it's fixed.
  const isAnswerIssue = (issue: Issue) =>
    issue.kind === "problem" || (issue.kind === "missing" && !!draft.text);
  const answerProblem = issues.find(isAnswerIssue);
  const cannotKeep = !!answerProblem;
  const isLeftOut = decision === "reject" || (!decision && isLeftOutByDefault);

  useImportShortcuts({ onDecide, isPaused: isAiFixing, cannotKeep });

  // Once AI has changed the answer, there's nothing left for it to do here.
  const canAiFix =
    !!aiFix && !aiChange && decision !== "approve" && !!onFixAndApprove;
  const fixButton =
    canAiFix ? <AiFixButton fix={aiFix} isFixing={isAiFixing} onFixAndApprove={onFixAndApprove} /> : null;
  const shownIssues = issues.filter((issue) => !isAnswerIssue(issue));
  const firstFixableIssue = shownIssues.findIndex(
    (issue) => issue.kind !== "duplicate",
  );

  return (
    <article
      aria-label={`Question ${position + 1} of ${total}`}
      className="grid gap-3 rounded-lg bg-ink-50 p-4"
    >
      <ImportCardHeader
        draft={draft}
        position={position}
        total={total}
        decision={decision}
        isLeftOutByDefault={isLeftOutByDefault}
        isAiChecked={isAiChecked}
        onMove={onMove}
      />

      <p
        className={cn(
          "text-lg leading-snug font-bold text-pretty",
          decision === "reject" && "text-ink-600",
        )}
      >
        {draft.text || "(no question text)"}
      </p>

      <ImportCardIssues
        issues={shownIssues}
        draft={draft}
        fixButton={fixButton}
        firstFixableIssue={firstFixableIssue}
        onApplyFix={onApplyFix}
      />

      {aiChange && <AiChangeNote change={aiChange} source={aiSource} />}

      {hasAnswerField && (
        <AnswerPanel item={item} onEdit={onEdit} aiChange={aiChange} isAiChecked={isAiChecked} />
      )}

      <div
        role="group"
        aria-label="Decision"
        className="flex flex-wrap justify-end gap-2 border-t border-ink-200 pt-3"
      >
        {/* No Keep: "Approve N and continue" keeps every question. A left-out one can be put back. */}
        {isLeftOut ? (
          <Button
            variant="link"
            size="sm"
            aria-keyshortcuts="K"
            title={
              answerProblem
                ? answerProblem.detail || "Choose the correct answer first."
                : "Shortcut: K"
            }
            disabled={isAiFixing || cannotKeep}
            onClick={() => onDecide("approve")}
          >
            Put back
          </Button>
        ) : (
          <Button
            variant="link"
            size="sm"
            aria-keyshortcuts="L"
            title="Shortcut: L"
            disabled={isAiFixing}
            onClick={() => onDecide("reject")}
          >
            Leave out this question
          </Button>
        )}
      </div>
    </article>
  );
}
