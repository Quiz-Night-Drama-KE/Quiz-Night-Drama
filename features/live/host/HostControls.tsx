"use client";

import { ExternalLinkIcon, MonitorIcon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { HostStep } from "@/lib/live/state";
import { abandonGame, advance } from "../actions";
import { Disputes } from "../marking/Disputes";
import { FinalPhase } from "./FinalPhase";
import { HostLobby } from "./HostLobby";
import { formatPin, nightProgress, plural, type AnswerOf } from "./hostHelpers";
import { Progress } from "@/components/ui/feedback/progress";
import { MarkingPhase } from "../marking/MarkingPhase";
import { QuestionPhase } from "./QuestionPhase";
import type { HostGame } from "../queries";
import { useGameEvents } from "../useGameEvents";

/** The host's controls for the running game. Every change also tells the venue screen and phones to refresh. */
export function HostControls({ game, joinUrl }: Readonly<{ game: HostGame; joinUrl: string }>) {
  const router = useRouter();
  // Team activity (answers, joins, flags) refreshes too, so the answered count keeps up.
  const notify = useGameEvents(game.id, () => router.refresh(), { onActivity: true });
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

  const progress = nightProgress(game);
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
          {progress && (
            <div className="mt-1 grid max-w-sm gap-1.5">
              <p className="text-sm font-bold text-ink-900">{progress.label}</p>
              <Progress aria-label="How far through the night" value={progress.value} max={progress.max} className="**:data-[slot=progress-track]:h-1.5" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* The lobby has its own step 1 for this; later phases keep it in the header. */}
          {game.phase !== "lobby" && (
            <a href="/screen" target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <MonitorIcon aria-hidden className="size-4" />
              Open the venue screen
              <ExternalLinkIcon aria-hidden className="size-3.5" />
            </a>
          )}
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

      {game.phase === "lobby" && <HostLobby game={game} joinUrl={joinUrl} isPending={isPending} onError={setError} onStart={() => step("startRound")} withNotify={withNotify} />}

      {game.phase === "question" && round && <QuestionPhase game={game} roundIndex={game.currentRound} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {game.phase === "marking" && round && <MarkingPhase game={game} round={round} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {/* Folded away under the game mid-play; first thing at the break, where they unlock the final scores. */}
      {game.phase !== "lobby" && game.disputes.length > 0 && <Disputes game={game} disputes={game.disputes} teamName={teamName} answerOf={answerOf} onSettle={run} />}

      {game.phase === "final" && <FinalPhase game={game} isPending={isPending} run={run} />}

      {/* Away from the game's own actions, at the foot of the page: a destructive button, guarded by type-to-confirm. */}
      <div className="flex justify-end border-t border-ink-200 pt-4">
        <Button variant="destructive" size="sm" onClick={() => setIsEndDialogOpen(true)}>
          End without saving
        </Button>
      </div>
    </div>
  );
}
