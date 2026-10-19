"use client";

import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { HostStep } from "@/lib/live/state";
import { describeAnswer } from "@/lib/questions/storage";
import type { AnswerOf, RunAction } from "./hostHelpers";
import { TeamMarkRow } from "./TeamMarkRow";
import type { HostGame } from "./queries";

type MarkingPhaseProps = {
  game: HostGame;
  round: HostGame["rounds"][number];
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
  run: RunAction;
};

/** A marked round: every team's answer with its mark, which the host can change. */
export function MarkingPhase({ game, round, isPending, onStep, answerOf, run }: Readonly<MarkingPhaseProps>) {
  const isLastRound = game.currentRound >= game.rounds.length - 1;
  const nextLabel = isLastRound ? "Finish quiz" : `Start round ${round.number + 2}: ${game.rounds[game.currentRound + 1]?.topic ?? ""}`;
  return (
    <section aria-labelledby="marking-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="success">Round {round.number + 1} marked</Chip>
      </div>
      <p className="text-sm text-ink-600">
        Answers were marked automatically: typed answers ignore capitals, spacing, punctuation and accents, and small typos are accepted (shown as close match). Tap a mark to change it.
      </p>
      <h2 id="marking-heading" className="font-bold">
        Round {round.number + 1} answers
      </h2>
      <ol className="grid gap-3">
        {round.questions
          .filter((item) => item.question.type !== "info")
          .map((item, index) => (
            <li key={item.id} className="grid gap-1.5 border-b border-ink-100 pb-3">
              <p className="text-[0.92rem]">
                <b>{index + 1}.</b> {item.question.text} <span className="text-ink-600">→ {describeAnswer(item.question)}</span>
              </p>
              {game.teams.map((team) => (
                <TeamMarkRow key={team.id} gameId={game.id} team={team} questionId={item.id} answer={answerOf(team.id, item.id)} isPending={isPending} run={run} />
              ))}
            </li>
          ))}
      </ol>
      <Button className="justify-self-start" disabled={isPending} onClick={() => onStep(isLastRound ? "finish" : "nextRound")}>
        {nextLabel}
      </Button>
    </section>
  );
}
