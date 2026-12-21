import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SparklesIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/feedback/badge";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { QuestionDraft } from "@/lib/questions/types";
import type { Decision } from "../../review";

type ImportCardHeaderProps = {
  draft: QuestionDraft;
  position: number;
  total: number;
  decision: Decision | undefined;
  isLeftOutByDefault: boolean;
  isAiChecked: boolean;
  onMove: (step: number) => void;
};

/** The top of a question card: its place in the import, what happened to it, and previous/next. */
export function ImportCardHeader({ draft, position, total, decision, isLeftOutByDefault, isAiChecked, onMove }: Readonly<ImportCardHeaderProps>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-bold text-ink-600 tabular-nums">
          Question {position + 1} of {total}
        </span>
        <QuestionTypeChip type={draft.type} />
        {isAiChecked && (
          <Chip variant="info">
            <SparklesIcon aria-hidden />
            AI checked
          </Chip>
        )}
        {decision === "approve" && (
          <Chip variant="success">
            <CheckIcon aria-hidden />
            Kept
          </Chip>
        )}
        {/* Left out automatically: the line under the question already says why, so no chip. */}
        {decision === "reject" && !isLeftOutByDefault && (
          <Chip>
            <XIcon aria-hidden />
            Left out
          </Chip>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous question"
          disabled={position === 0}
          onClick={() => onMove(-1)}
        >
          <ChevronLeftIcon aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next question"
          disabled={position >= total - 1}
          onClick={() => onMove(1)}
        >
          <ChevronRightIcon aria-hidden />
        </Button>
      </div>
    </div>
  );
}
