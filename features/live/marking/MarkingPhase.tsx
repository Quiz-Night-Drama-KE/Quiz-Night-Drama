"use client";

import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/navigation/tabs";
import type { HostStep } from "@/lib/live/state";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer } from "@/lib/questions/storage";
import type { AnswerOf, RunAction } from "../host/hostHelpers";
import { RoundResultsTable } from "../results/RoundResultsTable";
import { TeamMarkRow } from "./TeamMarkRow";
import { ChevronDownIcon } from "@/components/icons";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/layout/collapsible";
import { CorrectAnswer } from "@/features/questions/CorrectAnswer";
import { isMarkedCorrect } from "@/lib/live/scoring";
import { StepActions } from "../host/StepActions";
import { needsALook } from "./needsALook";
import { showRoundResults } from "../actions";
import type { HostGame } from "../queries";

type MarkingPhaseProps = {
  game: HostGame;
  round: HostGame["rounds"][number];
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
  run: RunAction;
};

/**
 * A marked round: every team's answer with its mark, which the host can change. The venue screen
 * shows the check-in meanwhile; the host reveals the round's results when the marks are right.
 */
export function MarkingPhase({
  game,
  round,
  isPending,
  onStep,
  answerOf,
  run,
}: Readonly<MarkingPhaseProps>) {
  const isLastRound = game.currentRound >= game.rounds.length - 1;
  const results = game.roundResults.find(
    (entry) => entry.roundNumber === round.number,
  );
  const nextLabel = isLastRound
    ? "Start the break"
    : `Start round ${round.number + 2}: ${game.rounds[game.currentRound + 1]?.topic ?? ""}`;
  return (
    <section
      aria-labelledby="marking-heading"
      className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4"
    >
      <h2 id="marking-heading" className="sr-only">
        Round {round.number + 1}
      </h2>
      {/* Where teams stand first; each question's answers and marks a tab away. */}
      <Tabs defaultValue={results ? "rankings" : "questions"}>
        <TabsList>
          {results && <TabsTrigger value="rankings">Rankings</TabsTrigger>}
          <TabsTrigger value="questions">Questions</TabsTrigger>
        </TabsList>
        <TabsContent value="questions" className="grid gap-3 pt-3">
          <ol className="grid gap-2">
            {round.questions
              .filter((item) => item.question.type !== "info")
              .map((item, index) => {
                const right = game.teams.filter((team) =>
                  isMarkedCorrect(answerOf(team.id, item.id)),
                ).length;
                return (
                  <li key={item.id}>
                    {/* Collapsed with its tally; open by itself where a typed answer was marked wrong, the misspellings to rescue. */}
                    <Collapsible
                      defaultOpen={needsALook(item, game.teams, answerOf)}
                      className="group rounded-md border border-ink-200"
                    >
                      <CollapsibleTrigger className="flex w-full cursor-pointer items-start gap-2 px-3 py-2.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-focus-ring)">
                        <ChevronDownIcon
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 transition-transform group-data-open:rotate-180"
                        />
                        <span className="grid min-w-0 flex-1 gap-1">
                          <span className="text-[0.92rem]">
                            <b>{index + 1}.</b> {item.question.text}
                          </span>
                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
                            <CorrectAnswer>
                              {describeAnswer(item.question)}
                            </CorrectAnswer>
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
        </TabsContent>
        {results && (
          <TabsContent value="rankings" className="grid gap-2 pt-3">
            <p className="text-sm text-ink-600">
              {!game.leaderboardShown
                ? "The venue screen shows this table once you reveal the results."
                : results.isFinalRound
                  ? "The venue screen shows this table without totals, so the winner stays a surprise."
                  : "The venue screen shows this table now."}
            </p>
            <RoundResultsTable results={results} />
          </TabsContent>
        )}
      </Tabs>

      <StepActions>
        {game.leaderboardShown ? (
          <Button
            disabled={isPending}
            onClick={() => onStep(isLastRound ? "finish" : "nextRound")}
          >
            {nextLabel}
          </Button>
        ) : (
          <Button
            disabled={isPending}
            onClick={() => run(() => showRoundResults(game.id))}
          >
            Reveal the round results
          </Button>
        )}
      </StepActions>
    </section>
  );
}
