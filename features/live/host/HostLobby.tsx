"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon, InfoIcon, MonitorIcon, RefreshCwIcon, Trash2Icon } from "@/components/icons";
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
import { teamColourFill } from "@/components/brand/TeamAvatar";

type HostLobbyProps = {
  game: HostGame;
  joinUrl: string;
  isPending: boolean;
  onError: (message: string) => void;
  onStart: () => void;
  /** Runs an action and tells other screens when it worked. */
  withNotify: (action: () => Promise<{ error?: string }>) => Promise<{ error?: string }>;
};

/**
 * The lobby: on the left, getting the room ready and the PIN, large enough to read out across the room; on the
 * right, the teams as cards in their own colours as they join.
 */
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
      <div className="grid items-start gap-6 min-[860px]:grid-cols-2 min-[860px]:gap-8">
      <div className="grid gap-4">
      <ol aria-label="Get the room ready" className="grid gap-3">
        <li className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink-900 bg-white font-display text-sm font-extrabold text-ink-900">
            1
          </span>
          <a href="/screen" target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <MonitorIcon aria-hidden />
            <span className="sr-only">Step 1: </span>Open the venue screen on the TV
            <ExternalLinkIcon aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink-900 bg-white font-display text-sm font-extrabold text-ink-900">
            2
          </span>
          <span className="font-bold">
            <span className="sr-only">Step 2: </span>Teams scan the QR code or enter the PIN
          </span>
        </li>
      </ol>
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border-2 border-ink-900 bg-white px-5 py-4 shadow-[0_6px_0_var(--magenta-700)]">
        <div>
          <p className="font-bold text-ink-600">Game PIN for tonight</p>
          {/* Copying sits right by the PIN it shares, as an icon; New PIN is the one button on the side. */}
          <p className="flex items-center gap-1.5">
            <span className="font-display text-[clamp(2.6rem,5vw,4rem)] leading-none font-extrabold tracking-[0.06em] tabular-nums">{formatPin(game.pin)}</span>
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
          <PopoverTrigger openOnHover delay={100} render={<Button variant="link" size="sm" className="h-auto gap-1 px-0" />}>
            <InfoIcon aria-hidden />
            How the game works
          </PopoverTrigger>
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
      </div>
      <div className="grid gap-3">
      <h2 className="font-display text-lg font-extrabold">
        Teams ({game.maxTeams ? `${game.teams.length} of ${game.maxTeams}` : game.teams.length})
      </h2>
      {game.teams.length ? (
        <ul className="grid gap-3">
          {game.teams.map((team) => (
            <li
              key={team.id}
              className="flex items-center justify-between gap-2 rounded-xl border-2 border-ink-900 bg-white py-2 ps-3 pe-2 font-bold"
              style={{ boxShadow: `0 4px 0 ${teamColourFill(team.colour)}` }}
            >
              <TeamLabel team={team} className="gap-2.5 [&>svg]:size-8 [&>*:first-child]:size-8" />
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
        <p className="rounded-xl border-2 border-dashed border-ink-200 px-4 py-5 text-center text-ink-600">No teams yet. They appear here as they join.</p>
      )}
      </div>
      </div>
    </StepPanel>
  );
}
