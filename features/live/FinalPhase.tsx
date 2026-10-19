"use client";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { closeGame } from "./actions";
import { plural, type RunAction } from "./hostHelpers";
import type { HostGame } from "./queries";

/** Final scores, held back until every flagged mark is settled. */
export function FinalPhase({ game, isPending, run }: Readonly<{ game: HostGame; isPending: boolean; run: RunAction }>) {
  const openDisputes = game.disputes.filter((dispute) => dispute.status === "open");
  return (
    <section aria-labelledby="final-heading" className="grid gap-3 rounded-lg border border-ink-200 bg-white p-4">
      <h2 id="final-heading" className="font-display text-xl font-extrabold">
        Final scores
      </h2>
      {openDisputes.length ? (
        <Notice tone="warning">
          Settle {openDisputes.length} flagged mark{plural(openDisputes.length)} to unlock the final scores.
        </Notice>
      ) : (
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
      )}
      <Button className="justify-self-start" disabled={!!openDisputes.length || isPending} onClick={() => run(() => closeGame(game.id))}>
        Announce winners and close the night
      </Button>
      <p className="text-sm text-ink-600">Closing marks tonight’s questions as used at {game.venue}, so they won’t come up there again.</p>
    </section>
  );
}
