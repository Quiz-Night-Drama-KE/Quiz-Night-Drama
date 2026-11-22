"use client";

import { LoaderCircleIcon } from "@/components/icons";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { leaveGame } from "./actions";
import { PastRounds } from "./PastRounds";
import { PlayerHeader } from "./PlayerHeader";
import { ThisRound } from "./ThisRound";
import { useNewQuestionCue } from "./useNewQuestionCue";
import { usePlayerView } from "./usePlayerView";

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

function GameEnded() {
  return (
    <div className="grid gap-3">
      <h1 className="font-display text-[1.6rem] font-extrabold">This game has ended</h1>
      <p className="text-ink-600">Thanks for playing. Your host has the final scores.</p>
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
        <Button type="button" variant="destructive" size="sm" className="justify-self-start">
          Leave game
        </Button>
      }
      title="Leave this game?"
      description="This phone stops showing your team’s questions. To come back, enter the game PIN again on this phone."
      confirmLabel="Leave game"
      onConfirm={async () => {
        await leaveGame();
      }}
    />
  );
}

/** A team captain's phone: answer the open round, look back at marked rounds, flag wrong marks. */
export function PlayerScreen() {
  const { status, view, isReconnecting, refresh } = usePlayerView();
  const { newestId, isSoundOn, toggleSound } = useNewQuestionCue(view ? view.current.map((question) => question.id) : null);
  useEffect(() => {
    if (newestId) document.getElementById(`question-${newestId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [newestId]);

  if (status === "error") return <CouldNotLoad retry={() => void refresh()} />;
  if (status === "not_joined") return <NotJoined />;
  if (status === "ended") return <GameEnded />;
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
      <PlayerHeader view={view} isSoundOn={isSoundOn} toggleSound={toggleSound} />
      <Tabs defaultValue="now">
        <TabsList className="w-full">
          <TabsTrigger value="now">This round</TabsTrigger>
          <TabsTrigger value="past">Past rounds ({view.marked.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="now" className="pt-2">
          <ThisRound view={view} newestId={newestId} refresh={refresh} />
        </TabsContent>
        <TabsContent value="past" className="grid gap-4 pt-2">
          <PastRounds marked={view.marked} refresh={refresh} />
        </TabsContent>
      </Tabs>
      {/* Only in the lobby: once questions start there's no reason to leave, and a stray tap would cost the team. */}
      {view.phase === "lobby" && <LeaveGameButton />}
    </div>
  );
}
