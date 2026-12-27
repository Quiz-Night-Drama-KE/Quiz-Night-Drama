"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { HostStep } from "@/lib/live/state";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer } from "@/lib/questions/storage";
import type { AnswerOf, RunAction } from "../host/hostHelpers";
import { RoundResultsTable } from "../results/RoundResultsTable";
import { TeamMarkRow } from "./TeamMarkRow";
import { ChevronDownIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { CorrectAnswer } from "@/features/questions/CorrectAnswer";
import { isMarkedCorrect } from "@/lib/live/scoring";
import { StepPanel } from "../host/StepPanel";
import { needsALook } from "./needsALook";
import { showRoundResults } from "../actions";
import type { HostGame } from "../queries";
import { plural } from "@/lib/format/plural";
import { gameCheckin } from "@/lib/live/checkins";

type MarkingPhaseProps = {
  game: HostGame;
  round: HostGame["rounds"][number];
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
  run: RunAction;
};

/**
 * A marked round: where teams stand, with each question's marks folded away for corrections. The venue
 * screen shows the check-in meanwhile; the host reveals the round's results when the marks are right.
 */
export function MarkingPhase({ game, round, isPending, onStep, answerOf, run }: Readonly<MarkingPhaseProps>) {
  const isLastRound = game.currentRound >= game.rounds.length - 1;
  const results = game.roundResults.find((entry) => entry.roundNumber === round.number);
  const scored = round.questions;
  const toLookAt = scored.filter((item) => needsALook(item, game.teams, answerOf)).length;
  // One question's marks open at a time, starting with the first.
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(scored[0]?.id ?? null);
  const checkedIn = game.checkinCounts.reduce((sum, count) => sum + count, 0);
  // While the poll is up, how many teams have answered, so the host can wait for stragglers or move on.
  const pollOnScreen = gameCheckin(game, round.number)
    ? `The check-in poll: ${checkedIn} of ${plural(game.teams.length, "team")} answered`
    : "No scores yet";
  const nextLabel = isLastRound ? "Start the break" : `Start round ${round.number + 2}: ${game.rounds[game.currentRound + 1]?.topic ?? ""}`;

  const questions = (
    <ol className="grid gap-2">
      {scored.map((item, index) => {
        const right = game.teams.filter((team) => isMarkedCorrect(answerOf(team.id, item.id))).length;
        return (
          <li key={item.id}>
            {/* Each question shows its tally; opening one closes the last, so only one team list shows at a time. */}
            <Collapsible
              open={openQuestionId === item.id}
              onOpenChange={(isOpen) => setOpenQuestionId(isOpen ? item.id : null)}
              className="group rounded-md border border-ink-200"
            >
              <CollapsibleTrigger className="flex w-full cursor-pointer items-start gap-2 px-3 py-2.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-focus-ring)">
                <ChevronDownIcon aria-hidden className="mt-0.5 size-4 shrink-0 transition-transform group-data-open:rotate-180" />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="text-[0.92rem]">
                    <b>{index + 1}.</b> {item.question.text}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
                    <CorrectAnswer>{describeAnswer(item.question)}</CorrectAnswer>
                    <span className="tabular-nums">
                      {right} right, {game.teams.length - right} wrong
                    </span>
                  </span>
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="grid gap-1.5 border-t border-ink-100 px-3 py-2.5">
                {game.teams.map((team) => (
                  <TeamMarkRow
                    key={team.id}
                    gameId={game.id}
                    team={team}
                    questionId={item.id}
                    answer={answerOf(team.id, item.id)}
                    maxPoints={maxPointsOf(item.question)}
                    isPending={isPending}
                    run={run}
                  />
                ))}
              </CollapsibleContent>
            </Collapsible>
          </li>
        );
      })}
    </ol>
  );

  return (
    <StepPanel
      label={`Round ${round.number + 1} marked`}
      onScreen={game.leaderboardShown ? `Round ${round.number + 1} results` : pollOnScreen}
      status={
        game.leaderboardShown
          ? results?.isFinalRound
            ? "Shown without totals, so the winner stays a surprise."
            : "The results are up."
          : toLookAt
            ? `${plural(toLookAt, "question")} may need a second look. Check the marks, then reveal.`
            : "Check the marks, then reveal."
      }
      action={
        game.leaderboardShown ? (
          <Button disabled={isPending} onClick={() => onStep(isLastRound ? "finish" : "nextRound")}>
            {nextLabel}
          </Button>
        ) : (
          <Button disabled={isPending} onClick={() => run(() => showRoundResults(game.id))}>
            Reveal the round results
          </Button>
        )
      }
      details={{ label: `Questions and marks (${scored.length})`, content: questions, defaultOpen: toLookAt > 0 || !results }}
    >
      {results ? <RoundResultsTable results={results} /> : <p className="text-ink-600">No answers to rank in this round.</p>}
    </StepPanel>
  );
}
