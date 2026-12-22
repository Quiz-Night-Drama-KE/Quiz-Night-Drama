"use client";

import { LoaderCircleIcon, PlayIcon } from "@/components/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { DEFAULT_QUESTION_SECONDS, MAX_PLAYERS_PER_TEAM } from "@/lib/live/teamLimits";
import { startGame } from "../actions";

/**
 * Starts a ready night, then opens its host controls.
 * First asks how long teams get per question and, optionally, the players per team (any number of teams can join).
 */
type StartNightButtonProps = {
  nightId: string;
  /** Why the night can't go live yet ("" or missing when it can): the button is disabled and this explains why. */
  blocker?: string;
  /** Where the reason shows: under the button (cards and rows), or in a tooltip on hover (the night's page). */
  showReason?: "text" | "tooltip";
  /** Where to fix the blocker, when there is a page for it: shown as a link beside the reason (text mode). */
  fixHref?: string | null;
  size?: "sm" | "default";
  /** The night's seconds per question, to start the dialog from (30 when not known). */
  questionSeconds?: number;
  className?: string;
};

export function StartNightButton({ nightId, blocker = "", showReason = "text", fixHref = null, size = "sm", questionSeconds = DEFAULT_QUESTION_SECONDS, className }: Readonly<StartNightButtonProps>) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [playersPerTeam, setPlayersPerTeam] = useState("");
  const [seconds, setSeconds] = useState(String(questionSeconds));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const start = (limits: { maxTeams: string; playersPerTeam: string; questionSeconds: string }) =>
    startTransition(async () => {
      const result = await startGame(nightId, limits);
      setError(result.error ?? "");
      // Stay open, still "Going live…", until the host controls have loaded: closing first left a long, silent
      // wait on the old page, tempting a second click. The push inside the transition keeps it pending.
      if (!result.error) router.push("/live/game");
    });

  return (
    <>
      {blocker && showReason === "tooltip" ? (
        <Tooltip content={blocker} className={className}>
          <Button variant="accent" size={size} className={className} disabled aria-describedby={`${nightId}-blocker`}>
            <PlayIcon aria-hidden />
            Go live
          </Button>
          <span id={`${nightId}-blocker`} className="sr-only">
            {blocker}
          </span>
        </Tooltip>
      ) : (
        <Button variant="accent" size={size} className={className} disabled={!!blocker} aria-describedby={blocker ? `${nightId}-blocker` : undefined} onClick={() => setIsOpen(true)}>
          <PlayIcon aria-hidden />
          Go live
        </Button>
      )}
      {blocker && showReason === "text" && (
        <p id={`${nightId}-blocker`} className="text-sm text-ink-600">
          {blocker}
          {fixHref && (
            <>
              {" "}
              <Link href={fixHref} className="font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2">
                Fix it
              </Link>
            </>
          )}
        </p>
      )}
      <Dialog open={isOpen} onOpenChange={(open) => !isPending && setIsOpen(open)}>
        <DialogContent>
          <UnsavedChanges isDirty={!isPending && (playersPerTeam !== "" || seconds !== String(questionSeconds))} />
          <DialogTitle>Before you go live</DialogTitle>
          <DialogDescription>How long teams get per question, and how big a team can be.</DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              // Any number of teams can join: hosts don't cap teams, only their size.
              start({ maxTeams: "", playersPerTeam, questionSeconds: seconds });
            }}
          >
            <TextField
              id="limit-seconds"
              label="Seconds per question"
              hint="The clock shows on the venue screen and phones."
              type="number"
              inputMode="numeric"
              min={5}
              max={300}
              required
              value={seconds}
              onChange={(event) => setSeconds(event.target.value)}
            />
            <TextField
              id="limit-players"
              label="Players per team"
              hint="Leave it blank for no limit. Teams see it when they join."
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PLAYERS_PER_TEAM}
              placeholder="No limit"
              value={playersPerTeam}
              onChange={(event) => setPlayersPerTeam(event.target.value)}
            />
            <FormMessage>{error}</FormMessage>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="outline" disabled={isPending} />}>Cancel</DialogClose>
              <Button type="submit" variant="accent" disabled={isPending} aria-busy={isPending}>
                {isPending ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <PlayIcon aria-hidden />}
                {isPending ? "Going live…" : "Start the night"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
