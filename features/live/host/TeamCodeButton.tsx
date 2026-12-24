"use client";

import { useState, useTransition } from "react";
import { KeyIcon, LoaderCircleIcon, RefreshCwIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popovers/popover";
import { getTeamCode, newTeamCode, type TeamCodeResult } from "../actions";

/**
 * For a team whose phone died: the host looks up its rejoin code (fetched only when opened, so it never
 * sits on screen) to read out, or makes a new one if the old code got around. The team's phone keeps playing.
 */
export function TeamCodeButton({ teamId, teamName }: Readonly<{ teamId: string; teamName: string }>) {
  const [result, setResult] = useState<TeamCodeResult | null>(null);
  const [isConfirmingNew, setIsConfirmingNew] = useState(false);
  const [isPending, startTransition] = useTransition();
  const load = (action: () => Promise<TeamCodeResult>) => startTransition(async () => setResult(await action()));
  const code = result && "code" in result ? result.code : null;

  return (
    <Popover
      onOpenChange={(open) => {
        setIsConfirmingNew(false);
        if (open) load(() => getTeamCode(teamId));
        else setResult(null);
      }}
    >
      <PopoverTrigger render={<Button variant="ghost" size="sm" aria-label={`Team code for ${teamName}`} />}>
        <KeyIcon aria-hidden />
        Team code
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-72 gap-3">
        <PopoverTitle>{teamName}’s team code</PopoverTitle>
        <p className="text-sm text-ink-600">On the new phone, open the join page, tap “Already playing? Rejoin your team”, then enter the game PIN and this code.</p>
        {isPending ? (
          <p className="flex items-center gap-2 text-sm text-ink-600">
            <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Getting the code…
          </p>
        ) : code ? (
          <p className="font-display text-[2rem] leading-none font-extrabold tracking-[0.2em]" aria-label={code.split("").join(" ")}>
            {code}
          </p>
        ) : result && "error" in result ? (
          <p role="alert" className="text-sm text-danger">
            {result.error}
          </p>
        ) : null}
        {code &&
          !isPending &&
          (isConfirmingNew ? (
            <div className="grid gap-2 rounded-md bg-ink-50 p-3 text-sm">
              <p>The old code stops working. {teamName}’s phone keeps playing.</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setIsConfirmingNew(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setIsConfirmingNew(false);
                    load(() => newTeamCode(teamId));
                  }}
                >
                  Make a new code
                </Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="justify-self-start" onClick={() => setIsConfirmingNew(true)}>
              <RefreshCwIcon aria-hidden />
              New code
            </Button>
          ))}
      </PopoverContent>
    </Popover>
  );
}
