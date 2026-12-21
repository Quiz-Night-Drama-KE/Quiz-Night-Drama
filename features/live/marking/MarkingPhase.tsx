"use client";

import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import type { HostStep } from "@/lib/live/state";
import { maxPointsOf } from "@/lib/questions/music";
import { describeAnswer } from "@/lib/questions/storage";
import type { AnswerOf, RunAction } from "../host/hostHelpers";
import { RoundResultsTable } from "../results/RoundResultsTable";
import { TeamMarkRow } from "./TeamMarkRow";
import { CheckinStrip } from "../results/CheckinStrip";
import { checkinTally } from "@/lib/live/checkins";
import type { HostGame } from "../queries";

type MarkingPhaseProps = {
  game: HostGame;
  round: HostGame["rounds"][number];
  isPending: boolean;
  onStep: (step: HostStep) => void;
  answerOf: AnswerOf;
  run: RunAction;
};

/** A marked round: every team's answer with its mark, which the host can change. */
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
      <div className="flex flex-wrap items-center gap-2">
        <Chip variant="success">Round {round.number + 1} marked</Chip>
      </div>
      <h2 id="marking-heading" className="sr-only">
        Round {round.number + 1}
      </h2>
      {/* Answers and rankings apart: check the marks first, then look at where teams stand. */}
      <Tabs defaultValue="answers">
        <TabsList>
          <TabsTrigger value="answers">Answers</TabsTrigger>
          {results && <TabsTrigger value="rankings">Rankings</TabsTrigger>}
        </TabsList>
        <TabsContent value="answers" className="grid gap-3 pt-3">
          <p className="text-sm text-ink-600">
            Answers were marked automatically and strictly: typed answers
            ignore capitals, spacing, punctuation and accents, but a misspelling
            is wrong. Tap a mark to change it.
          </p>
          <ol className="grid gap-3">
            {round.questions
              .filter((item) => item.question.type !== "info")
              .map((item, index) => (
                <li
                  key={item.id}
                  className="grid gap-1.5 border-b border-ink-100 pb-3"
                >
                  <p className="text-[0.92rem]">
                    <b>{index + 1}.</b> {item.question.text}{" "}
                    <span className="text-ink-600">
                      → {describeAnswer(item.question)}
                    </span>
                  </p>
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
                </li>
              ))}
          </ol>
        </TabsContent>
        {results && (
          <TabsContent value="rankings" className="grid gap-2 pt-3">
            <p className="text-sm text-ink-600">
              {results.isFinalRound
                ? "The venue screen shows this table without totals, so the winner stays a surprise."
                : "The venue screen shows this table now."}
            </p>
            <RoundResultsTable results={results} />
          </TabsContent>
        )}
      </Tabs>
      <CheckinStrip checkin={checkinTally(game.id, game.currentRound, game.checkinCounts)} variant="host" />
      <Button
        className="justify-self-start"
        disabled={isPending}
        onClick={() => onStep(isLastRound ? "finish" : "nextRound")}
      >
        {nextLabel}
      </Button>
    </section>
  );
}
