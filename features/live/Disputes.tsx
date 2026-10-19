"use client";

import { Chip } from "@/components/ui/badge";
import { DisputeCard } from "./DisputeCard";
import { answerText, type AnswerOf, type RunAction } from "./hostHelpers";
import type { GameDispute, HostGame } from "./queries";

type DisputesProps = {
  game: HostGame;
  disputes: GameDispute[];
  teamName: (teamId: string) => string;
  answerOf: AnswerOf;
  onSettle: RunAction;
};

/** Marks teams have flagged, newest first. */
export function Disputes({ game, disputes, teamName, answerOf, onSettle }: Readonly<DisputesProps>) {
  const open = disputes.filter((dispute) => dispute.status === "open").length;
  const questionOf = (questionId: string) => game.rounds.flatMap((round) => round.questions).find((item) => item.id === questionId)?.question;
  return (
    <section aria-labelledby="disputes-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <h2 id="disputes-heading" className="flex items-center gap-2 font-bold">
        Flagged marks {open ? <Chip variant="destructive">{open} open</Chip> : <Chip variant="success">All settled</Chip>}
      </h2>
      {[...disputes].reverse().map((dispute) => (
        <DisputeCard
          key={dispute.id}
          dispute={dispute}
          team={teamName(dispute.teamId)}
          question={questionOf(dispute.questionId)}
          theirAnswer={answerText(answerOf(dispute.teamId, dispute.questionId)?.payload)}
          onSettle={onSettle}
        />
      ))}
    </section>
  );
}
