import { CheckCheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ImportItem, ImportStatus } from "@/lib/import/items";
import { cn } from "@/lib/utils";
import { type Decision, decisionFor, plural, type Review } from "./review";

const DECISION_LABEL: Record<Decision | "none", string> = { approve: "approved", reject: "rejected", none: "to decide" };

type QuestionProgressProps = {
  attention: ImportItem[];
  counts: Record<ImportStatus, number>;
  decided: number;
  undecided: number;
  position: number;
  decisions: Review["decisions"];
  isFilling: boolean;
  /** Some undecided questions lack answers, so approving all asks AI to fill them first. */
  willFillWithAi: boolean;
  onApproveRemaining: () => void;
  onJump: (index: number) => void;
};

/** How many questions are decided, the status counts, and a button per question to jump to it. */
export function QuestionProgress(props: Readonly<QuestionProgressProps>) {
  const { attention, counts, decided, undecided, position, decisions, isFilling, willFillWithAi, onApproveRemaining, onJump } = props;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1.5">
          <h3 className="font-extrabold">
            {decided} of {attention.length} decided
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {counts.ready > 0 && <Chip variant="success">{counts.ready} ready</Chip>}
            {counts.review > 0 && <Chip variant="warning">{counts.review} to review</Chip>}
            {counts.duplicate > 0 && <Chip variant="warning">{plural(counts.duplicate, "likely duplicate")}</Chip>}
            {counts.missing > 0 && <Chip variant="destructive">{counts.missing} missing</Chip>}
          </div>
        </div>
        {undecided > 0 && (
          <Button variant="outline" size="sm" disabled={isFilling} onClick={onApproveRemaining}>
            {isFilling ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : willFillWithAi ? <SparklesIcon aria-hidden /> : <CheckCheckIcon aria-hidden />}
            {isFilling ? "AI is filling answers…" : willFillWithAi ? "AI-fill & approve all" : "Approve all remaining"}
          </Button>
        )}
      </div>
      <Progress aria-label="Questions decided" value={decided} max={attention.length} className="**:data-[slot=progress-indicator]:bg-mint-400" />
      <nav aria-label="Jump to a question" className="flex flex-wrap gap-1.5">
        {attention.map((candidate, index) => {
          const decision = decisionFor(candidate, decisions);
          return (
            <Button
              key={candidate.index}
              variant="ghost"
              size="icon-sm"
              aria-label={`Question ${index + 1}: ${DECISION_LABEL[decision ?? "none"]}`}
              aria-current={index === position ? "true" : undefined}
              onClick={() => onJump(index)}
              className={cn(
                "size-8 rounded-full border-2 border-ink-200 bg-white text-xs text-ink-600 hover:bg-ink-50",
                decision === "approve" && "border-mint-400 bg-success-bg text-success",
                decision === "reject" && "border-danger/30 bg-danger-bg text-danger",
                index === position && "border-indigo-700 shadow-[0_0_0_2px_var(--indigo-100)]",
              )}
            >
              {index + 1}
            </Button>
          );
        })}
      </nav>
    </>
  );
}
