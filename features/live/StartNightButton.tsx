"use client";

import { PlayIcon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/form-fields";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { MAX_PLAYERS_PER_TEAM, MAX_TEAMS } from "@/lib/live/teamLimits";
import { startGame } from "./actions";

/**
 * Starts a ready night, then opens its host controls.
 * First asks for optional team limits: how many teams may join and how many players a team should have.
 */
type StartNightButtonProps = {
  nightId: string;
  /** The night's venue's usual limits, offered as the starting values. The host can change or clear them. */
  defaultMaxTeams?: number | null;
  defaultPlayersPerTeam?: number | null;
};

export function StartNightButton({ nightId, defaultMaxTeams, defaultPlayersPerTeam }: Readonly<StartNightButtonProps>) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const initialMaxTeams = defaultMaxTeams ? String(defaultMaxTeams) : "";
  const initialPlayersPerTeam = defaultPlayersPerTeam ? String(defaultPlayersPerTeam) : "";
  const [maxTeams, setMaxTeams] = useState(initialMaxTeams);
  const [playersPerTeam, setPlayersPerTeam] = useState(initialPlayersPerTeam);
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
      <Button variant="accent" onClick={() => setIsOpen(true)}>
        <PlayIcon aria-hidden />
        Start this night
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <UnsavedChanges isDirty={maxTeams !== initialMaxTeams || playersPerTeam !== initialPlayersPerTeam} />
          <DialogTitle>Before you go live</DialogTitle>
          <DialogDescription>
            Set how many teams can join and how many players each team should have. Leave either blank for no limit.{(initialMaxTeams || initialPlayersPerTeam) && " Filled in from this venue’s usual limits."}
          </DialogDescription>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              start({ maxTeams, playersPerTeam });
            }}
          >
            <div className="grid gap-4 min-[480px]:grid-cols-2">
              <TextField
                id="limit-max-teams"
                label="Most teams"
                hint="New teams are turned away once it’s full."
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_TEAMS}
                placeholder="No limit"
                value={maxTeams}
                onChange={(event) => setMaxTeams(event.target.value)}
              />
              <TextField
                id="limit-players"
                label="Players per team"
                hint="Shown to teams when they join."
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PLAYERS_PER_TEAM}
                placeholder="No limit"
                value={playersPerTeam}
                onChange={(event) => setPlayersPerTeam(event.target.value)}
              />
            </div>
            <FormMessage>{error}</FormMessage>
            <DialogFooter>
              <DialogClose render={<Button type="button" variant="ghost" />}>Cancel</DialogClose>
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
