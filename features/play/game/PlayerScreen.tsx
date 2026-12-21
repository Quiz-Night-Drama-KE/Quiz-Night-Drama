"use client";

import { LoaderCircleIcon } from "@/components/icons";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { Notice } from "@/components/ui/feedback/notice";
import { leaveGame } from "../actions";
import { PlayerHeader } from "./PlayerHeader";
import { PlayerLobby } from "./PlayerLobby";
import { PostGameRecap } from "../results/PostGameRecap";
import { TeamHero } from "../join/TeamHero";
import { ThisRound } from "../results/ThisRound";
import { useNewQuestionCue } from "./useNewQuestionCue";
import { usePlayerView } from "./usePlayerView";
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

/** "1st", "2nd", "3rd", "11th", "22nd"… */
function ordinal(rank: number): string {
  const tens = rank % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[rank % 10] ?? "th";
  return `${rank}${suffix}`;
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
  const place = view.result ? `${ordinal(view.result.rank)} of ${view.result.teamCount} teams` : null;
  return (
    <div className="grid gap-5">
      <h1 className="text-center font-display text-[1.6rem] font-extrabold">This game has ended</h1>
      <TeamHero as="h2" name={view.team.name} avatar={view.team.avatar} colour={view.team.colour} subtitle={view.title}>
        <dl className="grid w-full grid-cols-2 gap-2">
          <div className="grid gap-0.5 rounded-lg bg-indigo-50 px-3 py-3">
            <dt className="text-sm text-indigo-800">Score</dt>
            <dd className="font-display text-[1.75rem] leading-none font-extrabold text-indigo-800 tabular-nums">{view.score} pts</dd>
          </div>
          <div className="grid gap-0.5 rounded-lg bg-pink-50 px-3 py-3">
            <dt className="text-sm text-magenta-800">Finished</dt>
            <dd className="font-display text-[1.75rem] leading-none font-extrabold text-magenta-800">{place ? ordinal(view.result!.rank) : "—"}</dd>
          </div>
        </dl>
        <p className="text-ink-600">{place ? `You finished ${place}. Thanks for playing!` : "Thanks for playing! Your host has the final standings."}</p>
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
