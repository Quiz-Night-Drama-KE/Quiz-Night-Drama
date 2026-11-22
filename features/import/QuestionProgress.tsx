import {
  CheckCheckIcon,
  LoaderCircleIcon,
  SparklesIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { ImportItem } from "@/lib/import/items";
import { cn } from "@/lib/utils";
import { type Decision, decisionFor, type Review } from "./review";

const DECISION_LABEL: Record<Decision | "none", string> = {
  approve: "approved",
  reject: "rejected",
  none: "to decide",
};

type QuestionProgressProps = {
  attention: ImportItem[];
  undecided: number;
  position: number;
  decisions: Review["decisions"];
  isFilling: boolean;
  /** Some undecided questions lack answers, so approving all asks AI to fill them first. */
  willFillWithAi: boolean;
  onApproveRemaining: () => void;
  onJump: (index: number) => void;
};

/** How many questions are approved, and a button per question to jump to it. */
export function QuestionProgress(props: Readonly<QuestionProgressProps>) {
  const {
    attention,
    undecided,
    position,
    decisions,
    isFilling,
    willFillWithAi,
    onApproveRemaining,
    onJump,
  } = props;
  // Only approvals count: questions rejected (by you, or automatically as duplicates or missing answers) don't.
  const approved = attention.filter((candidate) => decisionFor(candidate, decisions) === "approve").length;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1.5">
          <h3 className="font-extrabold">
            {approved} of {attention.length} approved
          </h3>
        </div>
        {undecided > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={isFilling}
            onClick={onApproveRemaining}
          >
            {isFilling ? (
              <LoaderCircleIcon aria-hidden className="animate-spin" />
            ) : willFillWithAi ? (
              <SparklesIcon aria-hidden />
            ) : (
              <CheckCheckIcon aria-hidden />
            )}
            {isFilling
              ? "AI is filling answers…"
              : "AI-fill & approve all answers"}
          </Button>
        )}
      </div>
      <Progress
        aria-label="Questions approved"
        value={approved}
        max={attention.length}
      />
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
                decision === "approve" &&
                  "border-mint-400 bg-success-bg text-success",
                decision === "reject" &&
                  "border-danger/30 bg-danger-bg text-danger",
                index === position &&
                  "border-indigo-700 shadow-[0_0_0_2px_var(--indigo-100)]",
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
