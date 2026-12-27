"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { Notice } from "@/components/ui/feedback/notice";
import { leaveGame } from "../actions";
import { PlayerHeader } from "./PlayerHeader";
import { PlayerLoading } from "./PlayerLoading";
import { PlayerLobby } from "./PlayerLobby";
import { FinalPlace } from "../results/FinalPlace";
import { PostGameRecap } from "../results/PostGameRecap";
import { TeamHero } from "../join/TeamHero";
import { ThisRound } from "../results/ThisRound";
import { useNewQuestionCue } from "./useNewQuestionCue";
import { usePlayerView } from "./usePlayerView";
import type { PlayerView } from "@/lib/live/playerView";

/** The page's pastel for each stage: white while waiting, cream for questions, mint once a round is marked, white again while the winners are revealed and once the game ends. */
const STAGE_TINT = { lobby: "bg-white", question: "bg-cream-100", marking: "bg-mint-100", final: "bg-white" } as const;

function StageTint({ stage }: Readonly<{ stage: keyof typeof STAGE_TINT }>) {
  return <div aria-hidden className={`fixed inset-0 -z-10 transition-colors duration-700 ${STAGE_TINT[stage]}`} />;
}

function NotJoined() {
  return (
    <div className="grid gap-3">
      <h1 className="font-display text-[1.6rem] font-extrabold">Join a game</h1>
      <p className="text-ink-600">This phone isn’t in a game yet. Enter the PIN from the venue screen to join.</p>
      <p className="text-sm text-ink-600">
        Joined earlier on this phone? Enter the PIN again and you’ll be back in your team.
      </p>
      <Link href="/join" className={buttonVariants({ size: "lg" })}>
        Join a game
      </Link>
    </div>
  );
}

function GameEnded({ view }: Readonly<{ view: PlayerView | null }>) {
  const joinAnother = (
    <Link href="/join" className={buttonVariants({ variant: "outline" })}>
      Join another game
    </Link>
  );
  if (!view) {
    return (
      <div className="grid gap-4">
        <div className="grid gap-1">
          <h1 className="font-display text-[1.6rem] font-extrabold">This game has ended</h1>
          <p className="text-ink-600">Thanks for playing. Your host has the final scores.</p>
        </div>
        {joinAnother}
      </div>
    );
  }
  // The last leaderboard the team saw is their final place.
  return (
    <div className="grid gap-5">
      <h1 className="text-center font-display text-[1.6rem] font-extrabold">This game has ended</h1>
      <TeamHero as="h2" name={view.team.name} avatar={view.team.avatar} colour={view.team.colour} subtitle={view.title}>
        <FinalPlace rank={view.result?.rank ?? null} teamCount={view.result?.teamCount ?? null} score={view.score} />
      </TeamHero>
      {view.marked.length > 0 ? (
        <PostGameRecap view={view} />
      ) : (
        <p className="text-center text-ink-600">No rounds were marked in this game, so there are no answers to review.</p>
      )}
      {joinAnother}
    </div>
  );
}

function CouldNotLoad({ retry }: Readonly<{ retry: () => void }>) {
  return (
    <div role="alert" className="grid gap-3">
      <h1 className="font-display text-[1.6rem] font-extrabold">Can’t reach the game</h1>
      <p className="text-ink-600">Check your Wi-Fi or mobile data. We’ll keep trying.</p>
      <Button size="lg" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function ReconnectingBanner() {
  return (
    <Notice tone="warning" role="status" title="You’re offline. Reconnecting…">
      Answers can’t be saved until the connection is back.
    </Notice>
  );
}

function LeaveGameButton() {
  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="destructive" size="sm">
          Leave game
        </Button>
      }
      title="Leave this game?"
      description="This phone stops showing your team’s questions. To come back, enter the game PIN again. On another phone, add your team code."
      confirmLabel="Leave game"
      onConfirm={async () => {
        await leaveGame();
      }}
    />
  );
}

/** A team captain's phone: just the question being asked now, like the screen. */
export function PlayerScreen() {
  const { status, view, isReconnecting, refresh } = usePlayerView();
  const { newestId } = useNewQuestionCue(view ? view.current.map((question) => question.id) : null);
  useEffect(() => {
    if (newestId) document.getElementById(`question-${newestId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [newestId]);

  if (status === "error") return <CouldNotLoad retry={() => void refresh()} />;
  if (status === "not_joined") return <NotJoined />;
  if (status === "ended") return <GameEnded view={view} />;
  if (status === "loading" || !view) {
    return <PlayerLoading />;
  }

  return (
    <div className="grid gap-4">
      <StageTint stage={view.phase === "lobby" || view.phase === "question" || view.phase === "marking" ? view.phase : "final"} />
      {isReconnecting && <ReconnectingBanner />}
      <p aria-live="polite" className="sr-only">
        {newestId ? `New question: ${view.current.find((question) => question.id === newestId)?.text ?? ""}` : ""}
      </p>
      {/* Leaving is only offered in the lobby: once questions start, a stray tap would cost the team. */}
      {view.phase === "lobby" ? (
        <PlayerLobby view={view} leaveGame={<LeaveGameButton />} />
      ) : (
        <>
          <PlayerHeader view={view} />
          <ThisRound view={view} newestId={newestId} refresh={refresh} />
        </>
      )}
    </div>
  );
}
