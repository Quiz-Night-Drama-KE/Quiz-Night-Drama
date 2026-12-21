"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Input } from "@/components/ui/inputs/input";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";
import { settleDispute } from "../actions";
import type { RunAction } from "../host/hostHelpers";
import type { GameDispute } from "../queries";

type DisputeCardProps = {
  dispute: GameDispute;
  team: string;
  question: Question | undefined;
  theirAnswer: string;
  onSettle: RunAction;
};

function DisputeStatusChip({ status }: Readonly<{ status: GameDispute["status"] }>) {
  if (status === "open") return <Chip variant="outline">To review</Chip>;
  if (status === "awarded") return <Chip variant="success">Point awarded</Chip>;
  return <Chip>Mark kept</Chip>;
}

/** One flagged mark: what the team said, and the host's reply and decision. */
export function DisputeCard({ dispute, team, question, theirAnswer, onSettle }: Readonly<DisputeCardProps>) {
  const [reply, setReply] = useState("");
  const [acceptInFuture, setAcceptInFuture] = useState(false);
  const isOpen = dispute.status === "open";
  useUnsavedChanges(isOpen && (reply.trim() !== "" || acceptInFuture));
  return (
    <div className={isOpen ? "grid gap-2 rounded-md border border-warning/30 bg-warning-bg p-3" : "grid gap-2 rounded-md border border-ink-200 bg-ink-50 p-3"}>
      <div className="flex items-center justify-between gap-2">
        <b>{team}</b>
        <DisputeStatusChip status={dispute.status} />
      </div>
      <p className="text-sm">{question?.text}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <dt className="font-bold">Their answer</dt>
        <dd>{theirAnswer}</dd>
        <dt className="font-bold">Expected</dt>
        <dd>{question ? describeAnswer(question) : ""}</dd>
        {dispute.note && (
          <>
            <dt className="font-bold">Their note</dt>
            <dd>{dispute.note}</dd>
          </>
        )}
        {dispute.reply && (
          <>
            <dt className="font-bold">Your reply</dt>
            <dd>{dispute.reply}</dd>
          </>
        )}
      </dl>
      {isOpen && (
        <>
          <Input aria-label={`Reply to ${team} (optional)`} placeholder="Reply to the team (optional)" maxLength={300} value={reply} onChange={(event) => setReply(event.target.value)} />
          {question?.type === "typeanswer" && (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={acceptInFuture} onCheckedChange={setAcceptInFuture} />
              If I award it, accept this answer in future
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => onSettle(() => settleDispute(dispute.id, "kept", reply, false))}>
              Keep the mark
            </Button>
            <Button size="sm" onClick={() => onSettle(() => settleDispute(dispute.id, "awarded", reply, acceptInFuture))}>
              Award the point
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
