"use client";

import { MonitorIcon } from "@/components/icons";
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
import { nightProgress, type AnswerOf } from "./hostHelpers";
import { Progress } from "@/components/ui/feedback/progress";
import { MarkingPhase } from "../marking/MarkingPhase";
import { QuestionPhase } from "./QuestionPhase";
import { TeamsFold } from "./TeamsFold";
import type { HostGame } from "../queries";
import { useGameEvents } from "../useGameEvents";
import { formatPin } from "@/lib/format/pin";
import { pluralSuffix } from "@/lib/format/plural";

export function HostControls({ game, joinUrl }: Readonly<{ game: HostGame; joinUrl: string }>) {
  const router = useRouter();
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
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <header className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex items-start justify-between gap-3 max-[640px]:flex-col max-[640px]:gap-1.5">
          <div className="grid min-w-0 gap-0.5">
            <h1 className="font-display text-[1.4rem] leading-tight font-extrabold wrap-break-word min-[860px]:text-[1.65rem]">{game.title}</h1>
            <p className="text-sm text-ink-600">
              PIN <b className="text-ink-900 tabular-nums">{formatPin(game.pin)}</b>, {game.teams.length} team{pluralSuffix(game.teams.length)}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 max-[640px]:w-full max-[640px]:justify-between">
            {game.phase !== "lobby" && (
              <a href="/screen" target="_blank" rel="noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <MonitorIcon aria-hidden className="size-4" />
                Venue screen
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            {game.phase !== "closed" && (
              <Button variant="ghost-destructive" size="sm" className="max-[640px]:px-1" onClick={() => setIsEndDialogOpen(true)}>
                End without saving
              </Button>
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
        {progress && (
          <div className="grid gap-1.5">
            <p className="text-sm font-bold text-ink-900">{progress.label}</p>
            <Progress aria-label="How far through the night" value={progress.value} max={progress.max} className="**:data-[slot=progress-track]:h-1.5" />
          </div>
        )}
      </header>

      <FormMessage>{error}</FormMessage>

      {game.phase === "lobby" && <HostLobby game={game} joinUrl={joinUrl} isPending={isPending} onError={setError} onStart={() => step("startRound")} withNotify={withNotify} />}

      {game.phase === "question" && round && <QuestionPhase game={game} roundIndex={game.currentRound} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {game.phase === "marking" && round && <MarkingPhase game={game} round={round} isPending={isPending} onStep={step} answerOf={answerOf} run={run} />}

      {(game.phase === "question" || game.phase === "marking") && <TeamsFold teams={game.teams} />}

      {game.phase !== "lobby" && game.disputes.length > 0 && <Disputes game={game} disputes={game.disputes} teamName={teamName} answerOf={answerOf} onSettle={run} />}

      {(game.phase === "final" || game.phase === "closed") && <FinalPhase game={game} isPending={isPending} run={run} />}
    </div>
  );
}
