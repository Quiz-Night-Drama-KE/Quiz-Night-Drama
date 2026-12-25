"use client";

import { CheckIcon, TrophyTileIcon } from "@/components/icons";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { downloadResultsCsv } from "@/lib/live/resultsCsv";
import { podium, type PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { closeGame, revealPlace } from "../actions";
import { type RunAction } from "./hostHelpers";
import { StepPanel } from "./StepPanel";
import type { HostGame } from "../queries";
import { pluralSuffix } from "@/lib/format/plural";

const REVEAL_LABELS = { 3: "Reveal 2nd runner-up", 2: "Reveal 1st runner-up", 1: "Reveal winner" } as const;

function PodiumCard({ place, isOnScreen }: Readonly<{ place: PodiumPlace; isOnScreen: boolean }>) {
  const isWinner = place.place === 1;
  return (
    <li className={cn("grid content-start gap-1 rounded-lg border p-3", isWinner ? "border-pink-200 bg-pink-50" : "border-ink-200 bg-white")}>
      <p className="flex items-center gap-1.5 text-sm font-bold text-ink-600">
        {isWinner && <TrophyTileIcon aria-hidden className="size-5 text-pink-500" />}
        {place.label}
      </p>
      <p className="font-display text-lg leading-tight font-extrabold">{place.teams.join(" & ")}</p>
      <p className="text-sm text-ink-600 tabular-nums">
        {place.score} point{pluralSuffix(place.score)}
        {place.teams.length > 1 && ", tied"}
        {place.isAheadOnTime && ", ahead on time"}
      </p>
      {isOnScreen && (
        <p className="flex items-center gap-1 text-sm font-bold text-success">
          <CheckIcon aria-hidden className="size-4" /> On the venue screen
        </p>
      )}
    </li>
  );
}

/** The break: the podium for the host only, revealed one place at a time; revealing the winner ends the quiz. */
export function FinalPhase({ game, isPending, run }: Readonly<{ game: HostGame; isPending: boolean; run: RunAction }>) {
  const openDisputes = game.disputes.filter((dispute) => dispute.status === "open");
  const places = podium(game.standings);
  // Podium order on the card set: 2nd runner-up, 1st runner-up, winner.
  const podiumOrder = [...places].reverse();
  const nextPlace = game.revealStep === null ? places.at(-1) : places.find((place) => place.place === (game.revealStep ?? 0) - 1);
  const isRevealedOnScreen = (place: PodiumPlace) => game.revealStep !== null && place.place >= game.revealStep;
  const revealedCount = places.filter(isRevealedOnScreen).length;

  const isOver = game.phase === "closed";
  // The winner is on screen but saving the results failed: the host can try saving again.
  const isUnsaved = !isOver && game.revealStep === 1;

  const onScreenPlace = places.find((place) => place.place === game.revealStep);

  return (
    <StepPanel
      label={isOver ? "The quiz is over" : "The break"}
      onScreen={
        onScreenPlace
          ? `${onScreenPlace.label}: ${onScreenPlace.teams.join(" & ")}${onScreenPlace.place === 1 ? ", then the final rankings with every round’s scores" : ", on the podium"}`
          : "The break: winners after it"
      }
      status={
        isOver
          ? "The quiz is over and tonight’s results are saved."
          : isUnsaved
            ? "The winner is on screen. Save the results to end the quiz."
            : openDisputes.length
            ? null
            : nextPlace?.place === 1
              ? "Revealing the winner ends the quiz and saves the results."
              : `${revealedCount} of ${places.length} revealed, ending with the winner.`
      }
      action={
        isOver ? (
          <Link href={`/nights/${game.nightId}`} className={buttonVariants()}>
            See tonight’s results
          </Link>
        ) : isUnsaved ? (
          <Button disabled={isPending} onClick={() => run(() => closeGame(game.id))}>
            {isPending ? "Saving…" : "Save the results"}
          </Button>
        ) : nextPlace ? (
          <Button disabled={isPending || !!openDisputes.length} onClick={() => run(() => revealPlace(game.id, nextPlace.place))}>
            {REVEAL_LABELS[nextPlace.place]}
          </Button>
        ) : null
      }
      details={
        openDisputes.length
          ? undefined
          : {
              label: "Final standings",
              content: (
                <div className="grid gap-2">
                  <h3 className="sr-only">Final standings</h3>
                  <ol className="grid gap-1">
                    {game.standings.map((entry) => (
                      <li key={entry.teamId} className="flex justify-between border-b border-ink-100 py-1.5 tabular-nums">
                        <span>
                          {entry.rank}. {entry.name}
                        </span>
                        <b>{entry.score}</b>
                      </li>
                    ))}
                  </ol>
                  <Button variant="outline" size="sm" className="justify-self-start" onClick={() => downloadResultsCsv(game.title, game.standings, game.roundResults)}>
                    Download results (CSV)
                  </Button>
                </div>
              ),
            }
      }
    >
      <h2 className="font-display text-xl font-extrabold">{isOver ? "The quiz is over" : "The break"}</h2>
      {isUnsaved && (
        <Notice tone="warning" title="Tonight’s results aren’t saved yet">
          The winner is on the venue screen, but saving the results didn’t finish. Nothing is lost: save them again to end the quiz.
        </Notice>
      )}
      {openDisputes.length ? (
        <Notice tone="warning">
          Settle {openDisputes.length} flagged mark{pluralSuffix(openDisputes.length)} below to unlock the final scores.
        </Notice>
      ) : (
        // Only the host sees these until each place is revealed, from the bottom of the podium up.
        <ol aria-label="Podium" className="grid gap-2 min-[620px]:grid-cols-3">
          {podiumOrder.map((place) => (
            <PodiumCard key={place.place} place={place} isOnScreen={isRevealedOnScreen(place)} />
          ))}
        </ol>
      )}
    </StepPanel>
  );
}
