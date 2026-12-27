"use client";

import { useState } from "react";
import { XIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Input } from "@/components/ui/inputs/input";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { CorrectAnswer } from "@/features/questions/CorrectAnswer";
import { AnswerText } from "@/features/questions/OrderedAnswer";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { settleDispute } from "../actions";
import type { RunAction } from "../host/hostHelpers";
import { TeamLabel } from "../host/TeamLabel";
import type { GameDispute, GameTeam } from "../hostGameTypes";

type DisputeCardProps = {
  dispute: GameDispute;
  team: Pick<GameTeam, "name" | "avatar" | "colour">;
  /** Where the question sat, such as "Round 1, question 2". */
  where: string | null;
  question: Question | undefined;
  theirAnswer: string;
  onSettle: RunAction;
  /** Called with true once the card has slid away, and with false if settling failed and it should come back. */
  onSettled?: (isSettled: boolean) => void;
};

function DisputeStatusChip({ status }: Readonly<{ status: GameDispute["status"] }>) {
  if (status === "open") return <Chip variant="warning">To review</Chip>;
  if (status === "awarded") return <Chip variant="success">Point awarded</Chip>;
  return <Chip>Mark kept</Chip>;
}

/** One flagged mark: the team, their answer beside the right one, their note, and the host's reply and decision. */
export function DisputeCard({ dispute, team, where, question, theirAnswer, onSettle, onSettled }: Readonly<DisputeCardProps>) {
  const [reply, setReply] = useState("");
  const [acceptInFuture, setAcceptInFuture] = useState(false);
  // Once settled, the card slides out straight away and is dropped when the slide ends, without waiting for the server.
  const [isLeaving, setIsLeaving] = useState(false);
  const isOpen = dispute.status === "open";
  useUnsavedChanges(isOpen && !isLeaving && (reply.trim() !== "" || acceptInFuture));
  const settle = (outcome: "kept" | "awarded") =>
    onSettle(async () => {
      setIsLeaving(true);
      const result = await settleDispute(dispute.id, outcome, reply, outcome === "awarded" && acceptInFuture);
      if (result.error) {
        setIsLeaving(false);
        onSettled?.(false);
      }
      return result;
    });
  return (
    <article
      aria-label={`${team.name}’s flag`}
      aria-busy={isLeaving}
      onAnimationEnd={(event) => {
        if (isLeaving && event.target === event.currentTarget) onSettled?.(true);
      }}
      className={cn(
        "grid gap-3 rounded-lg border bg-white p-4",
        isOpen ? "border-warning/40 shadow-[inset_4px_0_0_var(--color-warning)]" : "border-ink-200",
        isLeaving && "pointer-events-none animate-out fill-mode-forwards fade-out-0 slide-out-to-right-12 duration-(--duration-slow)",
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <span className="grid min-w-0 gap-0.5">
          <TeamLabel team={team} className="font-bold [&>span:first-child]:size-8" />
          {where && <span className="text-sm text-ink-600">flagged {where}</span>}
        </span>
        <DisputeStatusChip status={dispute.status} />
      </header>
      {question && <p className="text-sm text-ink-600">{question.text}</p>}
      {/* Their answer beside the right one: the comparison is the decision. */}
      <dl className="grid gap-2 min-[560px]:grid-cols-2">
        <div className="grid gap-0.5 rounded-md bg-danger-bg px-3 py-2">
          <dt className="text-sm font-bold text-ink-700">Their answer</dt>
          <dd className="flex items-start gap-1 font-medium">
            <XIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
            <span className="min-w-0">{theirAnswer ? <AnswerText text={theirAnswer} /> : "No answer"}</span>
          </dd>
        </div>
        <div className="grid gap-0.5 rounded-md bg-success-bg px-3 py-2">
          <dt className="text-sm font-bold text-ink-700">Correct answer</dt>
          <dd>{question && <CorrectAnswer>{describeAnswer(question)}</CorrectAnswer>}</dd>
        </div>
      </dl>
      {dispute.note && (
        <blockquote className="border-l-2 border-ink-300 ps-3 text-sm">
          <span className="sr-only">Their note: </span>“{dispute.note}”
        </blockquote>
      )}
      {dispute.reply && (
        <p className="text-sm text-ink-600">
          <b className="text-ink-900">Your reply:</b> {dispute.reply}
        </p>
      )}
      {isOpen && (
        <div className="grid gap-2 border-t border-ink-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label={`Reply to ${team.name} (optional)`}
              placeholder="Reply to the team (optional)"
              maxLength={300}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              className="min-w-0 flex-1 basis-60"
            />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={isLeaving} onClick={() => settle("kept")}>
                Deny mark
              </Button>
              <Button size="sm" disabled={isLeaving} onClick={() => settle("awarded")}>
                Award mark
              </Button>
            </div>
          </div>
          {question?.type === "typeanswer" && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={acceptInFuture} onCheckedChange={setAcceptInFuture} />
              If I award it, accept this answer in future
            </label>
          )}
        </div>
      )}
    </article>
  );
}
