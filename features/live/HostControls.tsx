"use client";

import { EllipsisIcon, ExternalLinkIcon, MonitorIcon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormMessage } from "@/features/auth/FormMessage";
import type { HostStep } from "@/lib/live/state";
import { abandonGame, advance } from "./actions";
import { Disputes } from "./Disputes";
import { FinalPhase } from "./FinalPhase";
import { HostLobby } from "./HostLobby";
import { formatPin, plural, type AnswerOf } from "./hostHelpers";
import { MarkingPhase } from "./MarkingPhase";
import { QuestionPhase } from "./QuestionPhase";
import type { HostGame } from "./queries";
import { useGameEvents } from "./useGameEvents";
import { VenuePreview } from "./VenuePreview";

/** The host's controls for the running game. Every change also tells the venue screen and phones to refresh. */
export function HostControls({ game, joinUrl }: Readonly<{ game: HostGame; joinUrl: string }>) {
  const router = useRouter();
  const notify = useGameEvents(game.id, () => router.refresh());
  const [error, setError] = useState("");
  const [isEndDialogOpen, setIsEndDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.error ?? "");
      if (!result.error) notify();
    });
  const withNotify = async (action: () => Promise<{ error?: string }>) => {
    const result = await action();
    if (!result.error) notify();
    return result;
  };
  const step = (name: HostStep) => run(() => advance(game.id, name));

  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const teamName = (teamId: string) => game.teams.find((team) => team.id === teamId)?.name ?? "Team";
  const answerOf: AnswerOf = (teamId, questionId) => game.answers.find((answer) => answer.teamId === teamId && answer.questionId === questionId);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-[1.65rem] leading-tight font-extrabold min-[860px]:text-[2rem]">{game.title}</h1>
          <p className="text-ink-600">
            {game.venue}. Game PIN <b className="text-ink-900">{formatPin(game.pin)}</b>, {game.teams.length} team{plural(game.teams.length)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/screen"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-pill px-3 py-2 text-sm font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2"
          >
            <MonitorIcon aria-hidden className="size-4" />
            Open the venue screen
            <ExternalLinkIcon aria-hidden className="size-3.5" />
          </a>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="sm" aria-label="Game options" />}>
              <EllipsisIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onClick={() => setIsEndDialogOpen(true)}>
                End without saving
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ConfirmDialog
            open={isEndDialogOpen}
            onOpenChange={setIsEndDialogOpen}
            title="End this quiz without saving?"
            description="Scores are deleted and questions won’t be marked as used. The quiz goes back to Quiz nights as a draft."
            confirmLabel="End quiz"
            typeToConfirm="end quiz"
            onConfirm={() => withNotify(() => abandonGame(game.id))}
          />
        </div>
      </div>

      <FormMessage>{error}</FormMessage>

      <VenuePreview />

      {game.phase === "lobby" && <HostLobby game={game} joinUrl={joinUrl} isPending={isPending} onError={setError} onStart={() => step("startRound")} withNotify={withNotify} />}

      {game.phase === "question" && round && <QuestionPhase game={game} roundIndex={game.currentRound} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {game.phase !== "lobby" && game.disputes.length > 0 && <Disputes game={game} disputes={game.disputes} teamName={teamName} answerOf={answerOf} onSettle={run} />}

      {game.phase === "marking" && round && <MarkingPhase game={game} round={round} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {game.phase === "final" && <FinalPhase game={game} isPending={isPending} run={run} />}
    </div>
  );
}
