"use client";

import { LoaderCircleIcon } from "@/components/icons";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { leaveGame } from "./actions";
import { PlayerHeader } from "./PlayerHeader";
import { PlayerLobby } from "./PlayerLobby";
import { PostGameRecap } from "./PostGameRecap";
import { ThisRound } from "./ThisRound";
import { useNewQuestionCue } from "./useNewQuestionCue";
import { usePlayerView } from "./usePlayerView";
import { useScreenWakeLock } from "./useScreenWakeLock";
import type { PlayerView } from "@/lib/live/playerView";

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
  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="font-display text-[1.6rem] font-extrabold">This game has ended</h1>
        <p className="text-ink-600">
          {view
            ? `Thanks for playing ${view.title} with ${view.team.name}. Review your answers and the correct answers by round.`
            : "Thanks for playing. Your host has the final scores."}
        </p>
      </div>
      {view && view.marked.length > 0 && <PostGameRecap view={view} />}
      <Link href="/join" className={buttonVariants({ variant: "outline" })}>
        Join another game
      </Link>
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
        <Button type="button" variant="link" className="justify-self-start text-ink-600">
          Leave game
        </Button>
      }
      title="Leave this game?"
      description="This phone stops showing your team’s questions. To come back, enter the game PIN again. On another phone, add your team code from Phone options."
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
  const wakeLock = useScreenWakeLock();
  const { newestId } = useNewQuestionCue(view ? view.current.map((question) => question.id) : null);
  useEffect(() => {
    if (newestId) document.getElementById(`question-${newestId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [newestId]);

  if (status === "error") return <CouldNotLoad retry={() => void refresh()} />;
  if (status === "not_joined") return <NotJoined />;
  if (status === "ended") return <GameEnded view={view} />;
  if (status === "loading" || !view) {
    return (
      <p role="status" className="flex items-center gap-2 text-ink-600">
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Finding your game…
      </p>
    );
  }

  return (
    <div className="grid gap-4">
      {isReconnecting && <ReconnectingBanner />}
      <p aria-live="polite" className="sr-only">
        {newestId ? `New question: ${view.current.find((question) => question.id === newestId)?.text ?? ""}` : ""}
      </p>
      <PlayerHeader view={view} wakeLock={wakeLock} />
      {/* Leaving is only offered in the lobby: once questions start, a stray tap would cost the team. */}
      {view.phase === "lobby" ? <PlayerLobby wakeLock={wakeLock} leaveGame={<LeaveGameButton />} /> : <ThisRound view={view} newestId={newestId} refresh={refresh} />}
    </div>
  );
}
