"use client";

import { useState } from "react";
import { Chip } from "@/components/ui/feedback/badge";
import { ChevronDownIcon, FlagIcon } from "@/components/icons";
import { DisputeCard } from "./DisputeCard";
import { answerText, type AnswerOf, type RunAction } from "../host/hostHelpers";
import type { GameDispute, HostGame } from "../queries";
import { pluralSuffix } from "@/lib/format/plural";

type DisputesProps = {
  game: HostGame;
  disputes: GameDispute[];
  teamName: (teamId: string) => string;
  answerOf: AnswerOf;
  onSettle: RunAction;
};

/**
 * Marks teams have flagged and the host hasn't settled yet, newest first. A settled flag slides away,
 * and once none are left the section goes too. Settled at the break, where the final scores wait for them:
 * mid-game they fold into one quiet line, so the host keeps their eyes on the next question.
 */
export function Disputes({ game, disputes, teamName, answerOf, onSettle }: Readonly<DisputesProps>) {
  // Flags the host has just settled leave at once; the server's refresh catches up behind them.
  const [settledIds, setSettledIds] = useState<ReadonlySet<string>>(new Set());
  const markSettled = (disputeId: string, isSettled: boolean) =>
    setSettledIds((current) => {
      const next = new Set(current);
      if (isSettled) next.add(disputeId);
      else next.delete(disputeId);
      return next;
    });
  const openDisputes = disputes.filter((dispute) => dispute.status === "open" && !settledIds.has(dispute.id));
  const open = openDisputes.length;
  const isBreak = game.phase === "final";
  const questionOf = (questionId: string) => game.rounds.flatMap((round) => round.questions).find((item) => item.id === questionId)?.question;
  const teamOf = (teamId: string) => game.teams.find((team) => team.id === teamId) ?? { name: teamName(teamId), avatar: 0, colour: 0 };
  /** "Round 1, question 2", as teams numbered them. */
  const whereOf = (questionId: string) => {
    for (const round of game.rounds) {
      const index = round.questions.findIndex((item) => item.id === questionId);
      if (index >= 0) return `round ${round.number + 1}, question ${index + 1}`;
    }
    return null;
  };
  const cards = [...openDisputes].reverse().map((dispute) => (
    <DisputeCard
      key={dispute.id}
      dispute={dispute}
      team={teamOf(dispute.teamId)}
      where={whereOf(dispute.questionId)}
      question={questionOf(dispute.questionId)}
      theirAnswer={answerText(answerOf(dispute.teamId, dispute.questionId)?.payload)}
      onSettle={onSettle}
      onSettled={(isSettled) => markSettled(dispute.id, isSettled)}
    />
  ));

  if (!open) return null;

  if (isBreak) {
    return (
      <section aria-labelledby="disputes-heading" className="grid gap-3 rounded-xl surface-ink p-4">
        <h2 id="disputes-heading" className="flex items-center gap-2 font-bold">
          <FlagIcon aria-hidden className="size-4 text-ink-600" />
          Flagged marks <Chip variant="warning">{open} to review</Chip>
        </h2>
        {cards}
      </section>
    );
  }

  return (
    <details className="group rounded-xl surface-ink">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-2.5 text-sm text-ink-600 hover:bg-ink-50 [&::-webkit-details-marker]:hidden">
        <FlagIcon aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">
          <b className="text-ink-900">
            {open} flagged mark{pluralSuffix(open)}
          </b>{" "}
          to review at the break
        </span>
        <span className="shrink-0 font-semibold text-ink-900">
          <span className="group-open:hidden">Review now</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
        <ChevronDownIcon aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-3 border-t border-ink-200 p-4">{cards}</div>
    </details>
  );
}
