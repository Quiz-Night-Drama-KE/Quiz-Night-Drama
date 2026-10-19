"use client";

import { LoaderCircleIcon } from "@/components/icons";
import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { leaveGame } from "./actions";
import { PastRounds } from "./PastRounds";
import { PlayerHeader } from "./PlayerHeader";
import { ThisRound } from "./ThisRound";
import { useNewQuestionCue } from "./useNewQuestionCue";
import { usePlayerView } from "./usePlayerView";

function GameEnded() {
  return (
    <div className="grid gap-3">
      <h1 className="font-display text-[1.6rem] font-extrabold">This game has ended</h1>
      <p className="text-ink-600">The game you joined has finished, or this phone hasn’t joined one yet.</p>
      <Link href="/join" className={buttonVariants({ size: "lg" })}>
        Join a game
      </Link>
    </div>
  );
}

/** A team captain's phone: answer the open round, look back at marked rounds, flag wrong marks. */
export function PlayerScreen() {
  const { view, refresh } = usePlayerView();
  const { newestId, isSoundOn, toggleSound } = useNewQuestionCue(view ? view.current.map((question) => question.id) : null);
  useEffect(() => {
    if (newestId) document.getElementById(`question-${newestId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [newestId]);

  if (view === undefined) {
    return (
      <p role="status" className="flex items-center gap-2 text-ink-600">
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Finding your game…
      </p>
    );
  }
  if (view === null) return <GameEnded />;

  return (
    <div className="grid gap-4">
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
      <form action={leaveGame}>
        <Button type="submit" variant="link" size="sm">
          Leave game
        </Button>
      </form>
    </div>
  );
}
