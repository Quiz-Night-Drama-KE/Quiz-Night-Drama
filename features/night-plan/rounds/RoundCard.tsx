"use client";

import { Button } from "@/components/ui/button";
import { WarningIcon } from "@/components/icons";
import { Progress } from "@/components/ui/feedback/progress";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { PlannedQuestion, PlannedRound } from "../queries";
import { RoundActions } from "./RoundActions";
import { requestReview } from "../review/reviewRequest";
import { RoundQuestions } from "./RoundQuestions";

import type { AllowanceNote } from "@/lib/ai/allowance";
import { plural } from "@/lib/format/plural";

export type AiFillMessage = { roundId: string; text: string; isError: boolean };

type RoundCardProps = {
  nightId: string;
  round: PlannedRound;
  roundHandle: React.ReactNode;
  roundNumber: number;
  fillingRoundId: string | null;
  aiMessage: AiFillMessage | null;
  aiNote?: AllowanceNote | null;
  onFillWithAi: () => void;
  onAddQuestion: () => void;
  onEditQuestion: (item: PlannedQuestion) => void;
  otherTopics?: string[];
};

/** One round: progress towards its planned count, picking from the database first (AI fills the gaps), add question and its question list. */
export function RoundCard({
  nightId,
  round,
  roundHandle,
  roundNumber,
  fillingRoundId,
  aiMessage,
  aiNote = null,
  onFillWithAi,
  onAddQuestion,
  onEditQuestion,
  otherTopics = [],
}: Readonly<RoundCardProps>) {
  const have = round.questions.length;
  const left = Math.max(0, round.plannedCount - have);
  const justFilled = aiMessage?.roundId === round.id && !aiMessage.isError;
  const toReview = round.questions.filter((item) => item.status === "pending").length;
  return (
    <div className="rounded-md border border-ink-200 bg-white">
      {/* On phones the buttons drop to their own row, so the topic and count keep the full width. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pr-4 pl-2">
        {roundHandle}
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-pink-500 font-extrabold text-indigo-700 shadow-[0_0_0_2px_var(--white),0_0_0_3.5px_var(--indigo-700)]"
        >
          {roundNumber}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold wrap-break-word">
            <span className="sr-only">Round {roundNumber}: </span>
            {round.topic}
          </h3>
          <p className="text-sm whitespace-nowrap text-ink-600 tabular-nums">
            {have} of {round.plannedCount} question
            {round.plannedCount === 1 ? "" : "s"}
          </p>
          {left > 0 && (
            <Progress
              aria-label={`Round ${roundNumber} questions`}
              value={round.questions.length}
              max={round.plannedCount}
              className="mt-1.5 max-w-55 **:data-[slot=progress-track]:h-1.5"
            />
          )}
        </div>
        <div className="max-[640px]:basis-full max-[640px]:ps-2">
        <RoundActions
          nightId={nightId}
          round={round}
          roundNumber={roundNumber}
          left={left}
          fillingRoundId={fillingRoundId}
          aiNote={aiNote}
          onFillWithAi={onFillWithAi}
          onAddQuestion={onAddQuestion}
          otherTopics={otherTopics}
        />
        </div>
      </div>
      {toReview > 0 && (
        // Only this round's waiting questions: each round shows its own count.
        <div className="px-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
              <WarningIcon aria-hidden className="size-4 shrink-0 text-warning" />
              <b>{`${plural(toReview, "question")} to review`}</b>
              <span className="text-ink-600">Approve them before the night can go live.</span>
            </p>
            <Button size="sm" variant="outline" onClick={() => requestReview(round.id)}>
              Review
            </Button>
          </div>
        </div>
      )}
      {/* Success needs no message: the review window opens on the new questions and the count above shows them. */}
      {aiMessage?.roundId === round.id && aiMessage.isError && (
        <div className="px-4 pb-3">
          <FormMessage>{aiMessage.text}</FormMessage>
        </div>
      )}
      {have > 0 && (
        // Opens itself once AI has added questions, so they're right there to check.
        <RoundQuestions
          key={justFilled ? "filled" : "list"}
          nightId={nightId}
          round={round}
          onEdit={onEditQuestion}
          defaultOpen={justFilled}
        />
      )}
    </div>
  );
}
