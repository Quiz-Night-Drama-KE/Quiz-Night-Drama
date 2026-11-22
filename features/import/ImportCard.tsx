import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, LoaderCircleIcon, SparklesIcon, XIcon } from "@/components/icons";
import { useId } from "react";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { AnswerPanel } from "./AnswerPanel";
import { type AiChange, type Decision, isOutOfDate } from "./review";

const STATUS_CHIP = {
  review: { label: "To review", variant: "warning" },
  duplicate: { label: "Likely duplicate", variant: "warning" },
  missing: { label: "Missing", variant: "destructive" },
} as const;

type ImportCardProps = {
  item: ImportItem;
  position: number;
  total: number;
  decision: Decision | undefined;
  onMove: (step: number) => void;
  onEdit: (draft: QuestionDraft) => void;
  onDecide: (decision: Decision) => void;
  /** What AI changed on this question, if anything. */
  aiChange?: AiChange;
  /** Where AI found today's answer, for an updated out-of-date question. */
  aiSource?: { title: string; url: string };
  /** The one-click AI fix this question can have: fill its answer, or update an out-of-date one to today's. */
  aiFix?: AiChange | null;
  isAiFixing?: boolean;
  onAiFixAndApprove?: () => void;
};

const AI_FIX_LABEL: Record<AiChange, string> = { answer: "AI-fill & approve", update: "AI-update & approve" };

const AI_CHANGE_NOTICE: Record<AiChange, { title: string; body: string }> = {
  answer: { title: "Answer filled in by AI", body: "Check it’s right before you import. Change it below if it isn’t." },
  update: { title: "Answer updated by AI to today’s", body: "AI looked it up online. Check it’s right before you import; if it wasn’t one of the options, it replaced a wrong one." },
};

/** One question that needs a look: its answer, any warnings, and approve or reject. */
export function ImportCard({ item, position, total, decision, onMove, onEdit, onDecide, aiChange, aiSource, aiFix, isAiFixing = false, onAiFixAndApprove }: Readonly<ImportCardProps>) {
  const answerId = useId();
  const chip = item.status === "ready" ? null : STATUS_CHIP[item.status];
  const { draft } = item;
  const hasAnswerPanel = !!draft.text && draft.type !== "info";
  return (
    <article
      aria-label={`Question ${position + 1} of ${total}`}
      className={cn(
        "grid gap-2.5 rounded-md border border-ink-200 bg-white px-4 py-4",
        decision === "approve" && "border-mint-400 bg-mint-50",
        decision === "reject" && "bg-ink-50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {chip && <Chip variant={chip.variant}>{chip.label}</Chip>}
          <QuestionTypeChip type={draft.type} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sm text-ink-600">
            Question {position + 1} of {total}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label="Previous question" disabled={position === 0} onClick={() => onMove(-1)}>
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next question" disabled={position >= total - 1} onClick={() => onMove(1)}>
            <ChevronRightIcon aria-hidden />
          </Button>
        </div>
      </div>
      <p className={cn("text-lg font-bold", decision === "reject" && "opacity-60")}>{draft.text || "(no question text)"}</p>
      {item.reason && decision !== "approve" && (
        <Notice tone="warning" title="Needs a look">
          {item.reason}
        </Notice>
      )}
      {aiChange && (
        <Notice tone="info" title={AI_CHANGE_NOTICE[aiChange].title}>
          {AI_CHANGE_NOTICE[aiChange].body}
          {aiSource && (
            <>
              {" "}
              Source:{" "}
              <a href={aiSource.url} target="_blank" rel="noopener noreferrer" className="font-bold text-link underline underline-offset-2">
                {aiSource.title}
              </a>
            </>
          )}
        </Notice>
      )}
      {hasAnswerPanel && <AnswerPanel id={answerId} draft={draft} onChange={onEdit} canTypeNewAnswer={isOutOfDate(item)} />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 pt-3">
        <p className="text-sm font-bold text-ink-600">
          <span aria-hidden className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-ink-100 text-xs text-ink-900">
            {hasAnswerPanel ? 2 : 1}
          </span>
          Keep this question?
        </p>
        <div role="group" aria-label="Decision" className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" aria-pressed={decision === "reject"} onClick={() => onDecide("reject")} className="aria-pressed:bg-danger-bg aria-pressed:text-danger">
            <XIcon aria-hidden />
            {decision === "reject" ? "Rejected" : "Reject"}
          </Button>
          {aiFix && decision !== "approve" && onAiFixAndApprove && (
            <Button variant="outline" size="sm" disabled={isAiFixing} onClick={onAiFixAndApprove}>
              {isAiFixing ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
              {isAiFixing ? "AI is working…" : AI_FIX_LABEL[aiFix]}
            </Button>
          )}
          <Button size="sm" aria-pressed={decision === "approve"} disabled={isAiFixing} onClick={() => onDecide("approve")}>
            <CheckIcon aria-hidden />
            {decision === "approve" ? "Approved" : "Approve"}
          </Button>
        </div>
      </div>
    </article>
  );
}
