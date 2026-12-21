"use client";

import { PlayIcon } from "@/components/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { MAX_PLAYERS_PER_TEAM } from "@/lib/live/teamLimits";
import { startGame } from "../actions";

/**
 * Starts a ready night, then opens its host controls.
 * First asks for an optional limit on players per team (any number of teams can join).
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
};

export function StartNightButton({ nightId, blocker = "", showReason = "text", fixHref = null, size = "sm" }: Readonly<StartNightButtonProps>) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [playersPerTeam, setPlayersPerTeam] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const start = (limits: { maxTeams: string; playersPerTeam: string }) =>
    startTransition(async () => {
      const result = await startGame(nightId, limits);
      setError(result.error ?? "");
      if (!result.error) {
        setIsOpen(false);
        router.push("/live/game");
      }
    });

  return (
    <>
      {blocker && showReason === "tooltip" ? (
        <Tooltip content={blocker}>
          <Button variant="accent" size={size} disabled aria-describedby={`${nightId}-blocker`}>
            <PlayIcon aria-hidden />
            Go live
          </Button>
          <span id={`${nightId}-blocker`} className="sr-only">
            {blocker}
          </span>
        </Tooltip>
      ) : (
        <Button variant="accent" size={size} disabled={!!blocker} aria-describedby={blocker ? `${nightId}-blocker` : undefined} onClick={() => setIsOpen(true)}>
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
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <UnsavedChanges isDirty={playersPerTeam !== ""} />
          <DialogTitle>Before you go live</DialogTitle>
          <DialogDescription>
            Set how many players each team can have, so teams know the limit (prizes usually set it). Leave it blank for no limit.
          </DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              // Any number of teams can join: hosts don't cap teams, only their size.
              start({ maxTeams: "", playersPerTeam });
            }}
          >
            <TextField
              id="limit-players"
              label="Players per team"
              hint="Shown on the venue screen and to teams when they join."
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
              <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" variant="accent" disabled={isPending}>
                <PlayIcon aria-hidden />
                {isPending ? "Starting…" : "Start the night"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
