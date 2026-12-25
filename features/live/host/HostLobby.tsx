"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon, MonitorIcon, RefreshCwIcon, Trash2Icon } from "@/components/icons";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { newPin, removeTeam } from "../actions";
import { formatPin } from "@/lib/format/pin";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popovers/popover";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import { StepPanel } from "./StepPanel";
import { TeamCodeButton } from "./TeamCodeButton";
import { TeamLabel } from "./TeamLabel";
import type { HostGame } from "../queries";
import { plural } from "@/lib/format/plural";

type HostLobbyProps = {
  game: HostGame;
  joinUrl: string;
  isPending: boolean;
  onError: (message: string) => void;
  onStart: () => void;
  /** Runs an action and tells other screens when it worked. */
  withNotify: (action: () => Promise<{ error?: string }>) => Promise<{ error?: string }>;
};

/** The lobby: PIN, join link and the teams that have joined so far. */
export function HostLobby({ game, joinUrl, isPending, onError, onStart, withNotify }: Readonly<HostLobbyProps>) {
  const [copied, setCopied] = useState(false);
  const copyJoinLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
    } catch {
      onError(`Copying didn’t work. The join link is ${joinUrl}`);
    }
  };

  return (
    <StepPanel
      label="Lobby"
      onScreen="The join screen, with the PIN and QR code"
      status={game.teams.length ? `${plural(game.teams.length, "team")} in. Late teams can still join.` : "Waiting for the first team to join."}
      action={
        <Button disabled={!game.teams.length || isPending} onClick={onStart}>
          Start round 1
        </Button>
      }
    >
      <div className="grid gap-4">
      <ol aria-label="Get the room ready" className="grid gap-3">
        <li className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-700 font-display text-sm font-extrabold text-white">
            1
          </span>
          <span className="font-bold">
            <span className="sr-only">Step 1: </span>Open the venue screen on the TV
          </span>
          <a href="/screen" target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <MonitorIcon aria-hidden />
            Open the venue screen
            <ExternalLinkIcon aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-700 font-display text-sm font-extrabold text-white">
            2
          </span>
          <span className="font-bold">
            <span className="sr-only">Step 2: </span>Teams scan the QR code or enter the PIN
          </span>
        </li>
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-pink-200 bg-pink-50 px-4 py-3">
        <div>
          <p className="text-sm text-ink-600">Game PIN for tonight</p>
          {/* Copying sits right by the PIN it shares, as an icon; New PIN is the one button on the side. */}
          <p className="flex items-center gap-1.5">
            <span className="font-display text-[1.8rem] leading-none font-extrabold tracking-[0.06em] tabular-nums">{formatPin(game.pin)}</span>
            <Tooltip content={copied ? "Copied" : "Copy join link"}>
              <Button variant="ghost" size="icon-sm" aria-label={copied ? "Join link copied" : "Copy join link"} onClick={copyJoinLink}>
                {copied ? <CheckIcon aria-hidden className="text-success" /> : <CopyIcon aria-hidden />}
              </Button>
            </Tooltip>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ConfirmDialog
            trigger={
              <Button variant="outline" size="sm">
                <RefreshCwIcon aria-hidden />
                New PIN
              </Button>
            }
            title="Make a new PIN?"
            description="The old PIN stops working, so give teams the new one. Teams already in stay in."
            confirmLabel="Make a new PIN"
            onConfirm={() => withNotify(() => newPin(game.id))}
          />
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-600">
        Teams join on their phones with the PIN or QR code, no app needed.
        <Popover>
          <PopoverTrigger render={<Button variant="link" size="sm" className="h-auto px-0" />}>How the game works</PopoverTrigger>
          <PopoverContent align="start" className="w-72">
            <PopoverTitle>How the game works</PopoverTitle>
            <ul className="grid list-disc gap-1 ps-4 text-sm text-ink-900">
              <li>One phone per team{game.playersPerTeam ? `, teams of up to ${game.playersPerTeam} players` : ""}.</li>
              <li>Late teams can join after you start.</li>
              <li>Ties go to the faster team.</li>
            </ul>
          </PopoverContent>
        </Popover>
      </p>
      <h2 className="font-bold">
        Teams ({game.maxTeams ? `${game.teams.length} of ${game.maxTeams}` : game.teams.length})
      </h2>
      {game.teams.length ? (
        <ul className="grid gap-1.5">
          {game.teams.map((team) => (
            <li key={team.id} className="flex items-center justify-between gap-2 border-b border-ink-100 py-1.5">
              <TeamLabel team={team} />
              <span className="flex shrink-0 items-center gap-1">
                <TeamCodeButton teamId={team.id} teamName={team.name} />
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${team.name}`}>
                      <Trash2Icon aria-hidden />
                    </Button>
                  }
                  title={`Remove ${team.name}?`}
                  description="Their phone is disconnected and any answers they gave tonight are deleted."
                  confirmLabel="Remove team"
                  onConfirm={() => withNotify(() => removeTeam(game.id, team.id))}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-600">No teams yet. They appear here as they join.</p>
      )}
      </div>
    </StepPanel>
  );
}
