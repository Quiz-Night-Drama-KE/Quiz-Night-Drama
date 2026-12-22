"use client";

import { CheckIcon, TrophyTileIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { Notice } from "@/components/ui/feedback/notice";
import { downloadResultsCsv } from "@/lib/live/resultsCsv";
import { podium, type PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { closeGame, revealPlace } from "../actions";
import { plural, type RunAction } from "./hostHelpers";
import type { HostGame } from "../queries";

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
        {place.score} point{plural(place.score)}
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

/** The break: final scores for the host only, an optional podium reveal, then closing the night. */
export function FinalPhase({ game, isPending, run }: Readonly<{ game: HostGame; isPending: boolean; run: RunAction }>) {
  const openDisputes = game.disputes.filter((dispute) => dispute.status === "open");
  const places = podium(game.standings);
  // Podium order on the card set: 2nd runner-up, 1st runner-up, winner.
  const podiumOrder = [...places].reverse();
  const nextPlace = game.revealStep === null ? places.at(-1) : places.find((place) => place.place === (game.revealStep ?? 0) - 1);
  const isRevealedOnScreen = (place: PodiumPlace) => game.revealStep !== null && place.place >= game.revealStep;
  const revealedCount = places.filter(isRevealedOnScreen).length;

  const leader = places.at(0);
  const leaderLine = leader && game.standings.length ? ` ${leader.teams.join(" & ")} ${leader.teams.length > 1 ? "lead" : "leads"} with ${leader.score} point${plural(leader.score)}.` : "";
  const endDescription = `Phones and the venue screen will show the quiz is over, and tonight’s questions are marked as used at ${game.venue}.${leaderLine} You can’t undo this.`;

  return (
    <section aria-labelledby="final-heading" className="grid gap-4 rounded-lg border border-ink-200 bg-white p-4">
      <div className="grid gap-1">
        <h2 id="final-heading" className="font-display text-xl font-extrabold">
          The break
        </h2>
        <p className="text-sm text-ink-600">The venue screen says winners are announced after the break. Final scores are only shown here until you reveal them.</p>
      </div>
      {openDisputes.length ? (
        <Notice tone="warning">
          Settle {openDisputes.length} flagged mark{plural(openDisputes.length)} to unlock the final scores.
        </Notice>
      ) : (
        <>
          <div className="grid gap-2">
            <h3 className="font-bold">Reveal on the venue screen (optional)</h3>
            <p className="text-sm text-ink-600">Each reveal shows one place after a short drum roll. Skip them and the screen shows nothing.</p>
            {/* One button that walks the podium: 2nd runner-up, 1st runner-up, then the winner. */}
            <div className="flex flex-wrap items-center gap-3">
              {nextPlace ? (
                <Button disabled={isPending} onClick={() => run(() => revealPlace(game.id, nextPlace.place))}>
                  {REVEAL_LABELS[nextPlace.place]}
                </Button>
              ) : (
                <p className="flex items-center gap-1 font-bold text-success">
                  <CheckIcon aria-hidden className="size-4" /> Every place is on the venue screen
                </p>
              )}
              <span className="text-sm text-ink-600 tabular-nums">
                {revealedCount} of {places.length} revealed
              </span>
            </div>
          </div>
          <ol aria-label="Podium" className="grid gap-2 min-[620px]:grid-cols-3">
            {podiumOrder.map((place) => (
              <PodiumCard key={place.place} place={place} isOnScreen={isRevealedOnScreen(place)} />
            ))}
          </ol>
          <div className="grid gap-1">
            <h3 className="font-bold">Final standings</h3>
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
            <Button variant="outline" className="justify-self-start" onClick={() => downloadResultsCsv(game.title, game.standings, game.roundResults)}>
              Download results (CSV)
            </Button>
          </div>
        </>
      )}
      <ConfirmDialog
        trigger={
          <Button className="justify-self-start" disabled={!!openDisputes.length || isPending}>
            End the quiz
          </Button>
        }
        title="End the quiz for everyone?"
        description={endDescription}
        confirmLabel="End the quiz"
        pendingLabel="Ending…"
        extra={
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => downloadResultsCsv(game.title, game.standings, game.roundResults)}>
            Download results first
          </Button>
        }
        onConfirm={async () => {
          run(() => closeGame(game.id));
        }}
      />
    </section>
  );
}
