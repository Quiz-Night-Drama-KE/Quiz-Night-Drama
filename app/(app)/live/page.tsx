import type { Metadata } from "next";
import { EmptyLiveIcon } from "@/components/icons";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getRunningGame, listNightsToStart } from "@/features/live/queries";
import { ReadyNightList } from "@/features/live/ReadyNightList";
import { RunningGameNotice } from "@/features/live/RunningGameNotice";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Go live – Quiz Night Drama" };

async function Live() {
  const [game, nights] = await Promise.all([getRunningGame(), listNightsToStart()]);
  return (
    <>
      {game && <RunningGameNotice gameId={game.id} title={game.title} />}
      <PageHeader title="Go live" description="Your draft nights and what each needs before it can start. Teams join with the PIN or QR code on the venue screen, one phone per team." />
      {nights.length ? (
        <ReadyNightList nights={nights} />
      ) : (
        <EmptyState
          title="No nights to start"
          icon={EmptyLiveIcon}
          action={
            <Link href="/plan" className={buttonVariants()}>
              Go to Plan
            </Link>
          }
        >
          Plan a night and it appears here, with anything it needs before going live.
        </EmptyState>
      )}
    </>
  );
}

export default function LivePage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Live />
    </Suspense>
  );
}
