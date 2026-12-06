import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  LoaderCircleIcon,
  SparklesIcon,
  WarningIcon,
  XIcon,
} from "@/components/icons";
import { useEffect, useId } from "react";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Notice } from "@/components/ui/notice";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { canApplyFix } from "@/lib/import/aiReview";
import type { ImportItem } from "@/lib/import/items";
import type { QuestionDraft } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { AnswerEditor } from "./AnswerEditor";
import type { Issue } from "./issues";
import { type AiChange, type Decision, isOutOfDate } from "./review";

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
  /** What AI changed on this question, if anything. */
  aiChange?: AiChange;
  /** Where AI found today's answer, for an updated out-of-date question. */
  aiSource?: { title: string; url: string };
  /** The one-click AI fix this question can have: fill its answer, or update an out-of-date one to today's. */
  aiFix?: AiChange | null;
  isAiFixing?: boolean;
  onAiFixAndApprove?: () => void;
};

const AI_FIX_LABEL: Record<AiChange, string> = {
  answer: "Review with AI",
  update: "Review with AI",
};

const AI_CHANGE_NOTE: Record<AiChange, string> = {
  answer: "Answer filled in by AI. Check it’s right.",
  update: "Answer updated by AI to today’s. Check it’s right.",
};

const ANSWER_HINT: Record<QuestionDraft["type"], string> = {
  button: "Choose the correct option.",
  checkbox: "Tick every option that’s correct.",
  range: "The correct number and the range you’ll accept.",
  typeanswer: "",
  reorder: "The items’ order in the file is the correct order.",
  music: "",
  info: "",
};

/** Keys that decide on the question on screen, unless the host is typing. */
const SHORTCUTS: Record<string, Decision> = { k: "approve", l: "reject" };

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
    aiChange,
    aiSource,
    aiFix,
    isAiFixing = false,
    onAiFixAndApprove,
  } = props;
  const answerId = useId();
  const { draft } = item;
  const hasAnswerField = !!draft.text && draft.type !== "info";

  // An answer problem (none chosen, or one that doesn't fit) isn't spelled out: Keep is simply disabled until it's fixed.
  const isAnswerIssue = (issue: Issue) =>
    issue.kind === "problem" || (issue.kind === "missing" && !!draft.text);
  const answerProblem = issues.find(isAnswerIssue);
  const cannotKeep = !!answerProblem;
  const isLeftOut = decision === "reject" || (!decision && isLeftOutByDefault);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest(
          "input, textarea, select, [role=combobox], [role=listbox], [contenteditable=true]",
        )
      )
        return;
      const shortcut = SHORTCUTS[event.key.toLowerCase()];
      if (!shortcut || isAiFixing || (shortcut === "approve" && cannotKeep))
        return;
      event.preventDefault();
      onDecide(shortcut);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onDecide, isAiFixing, cannotKeep]);

  // Once AI has changed the answer, there's nothing left for it to do here.
  const canAiFix =
    !!aiFix && !aiChange && decision !== "approve" && !!onAiFixAndApprove;
  const shownIssues = issues.filter((issue) => !isAnswerIssue(issue));
  const firstFixableIssue = shownIssues.findIndex(
    (issue) => issue.kind !== "duplicate",
  );

  return (
    <article
      aria-label={`Question ${position + 1} of ${total}`}
      className="grid gap-3 rounded-lg bg-ink-50 p-4"
    >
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

      <p
        className={cn(
          "text-lg leading-snug font-bold text-pretty",
          decision === "reject" && "text-ink-600",
        )}
      >
        {draft.text || "(no question text)"}
      </p>

      {(shownIssues.length > 0 || canAiFix) && (
        <ul aria-label="Needs a look" className="grid gap-1.5 text-[0.92rem]">
          {shownIssues.map((issue, issueIndex) => (
            <li
              key={`${issue.kind}-${issue.finding?.position ?? ""}`}
              className="flex gap-2"
            >
              <WarningIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-warning"
              />
              <div className="grid min-w-0 gap-1">
                {issue.kind === "duplicate" && issue.detail ? (
                  <Collapsible className="flex flex-wrap items-baseline gap-x-3">
                    <p className="text-ink-700">
                      <b className="text-ink-900">{issue.label}</b>
                    </p>
                    <CollapsibleTrigger
                      render={<Button variant="link" size="sm" />}
                    >
                      Show the question it matches
                    </CollapsibleTrigger>
                    <CollapsibleContent className="basis-full pt-1 text-ink-700">
                      “{issue.detail}”
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="text-ink-700">
                      <b className="text-ink-900">{issue.label}</b>
                      {issue.detail && <>: {issue.detail}</>}
                      {issue.finding?.fix?.text && (
                        <> Suggested wording: “{issue.finding.fix.text}”.</>
                      )}
                      {issue.finding?.fix?.answer && (
                        <> Suggested answer: “{issue.finding.fix.answer}”.</>
                      )}
                    </p>
                    {/* The one-click AI fix sits on the line of the first issue it fixes. */}
                    {canAiFix && issueIndex === firstFixableIssue && (
                      <Button
                        variant="link"
                        size="sm"
                        disabled={isAiFixing}
                        onClick={onAiFixAndApprove}
                      >
                        {isAiFixing ? (
                          <LoaderCircleIcon
                            aria-hidden
                            className="animate-spin"
                          />
                        ) : (
                          <SparklesIcon aria-hidden />
                        )}
                        {isAiFixing ? "AI is working…" : AI_FIX_LABEL[aiFix]}
                      </Button>
                    )}
                  </div>
                )}
                {issue.finding && canApplyFix(draft, issue.finding) && (
                  <Button
                    variant="link"
                    size="sm"
                    className="justify-self-start"
                    onClick={() => onApplyFix(issue.finding!.position)}
                  >
                    Use suggestion
                  </Button>
                )}
              </div>
            </li>
          ))}
          {canAiFix && firstFixableIssue === -1 && (
            <li>
              <Button
                variant="link"
                size="sm"
                disabled={isAiFixing}
                onClick={onAiFixAndApprove}
              >
                {isAiFixing ? (
                  <LoaderCircleIcon aria-hidden className="animate-spin" />
                ) : (
                  <SparklesIcon aria-hidden />
                )}
                {isAiFixing ? "AI is working…" : AI_FIX_LABEL[aiFix]}
              </Button>
            </li>
          )}
        </ul>
      )}

      {aiChange && (
        <Notice tone="info">
          {AI_CHANGE_NOTE[aiChange]}
          {aiSource && (
            <>
              {" "}
              Source:{" "}
              <a
                href={aiSource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-link underline underline-offset-2"
              >
                {aiSource.title}
              </a>
            </>
          )}
        </Notice>
      )}

      {hasAnswerField && (
        <div className="grid gap-1.5">
          <label htmlFor={answerId} className="text-sm font-bold text-ink-700">
            Correct answer
          </label>
          {ANSWER_HINT[draft.type] && (
            <p className="-mt-1 text-sm text-ink-600">
              {ANSWER_HINT[draft.type]}
            </p>
          )}
          <AnswerEditor
            id={answerId}
            draft={draft}
            onChange={onEdit}
            canTypeNewAnswer={isOutOfDate(item) && !aiChange && !isAiChecked}
          />
        </div>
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
