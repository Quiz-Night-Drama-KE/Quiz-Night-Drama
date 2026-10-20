import type { Metadata } from "next";
import { EmptyLiveIcon } from "@/components/icons";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { HostControls } from "@/features/live/HostControls";
import { getRunningGame, listNightsToStart } from "@/features/live/queries";
import { ReadyNightList } from "@/features/live/ReadyNightList";
import { joinUrlFor } from "@/features/live/venue";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Go live · Quiz Night Drama" };

async function Live() {
  const game = await getRunningGame();
  if (game) return <HostControls game={game} joinUrl={await joinUrlFor(game.pin)} />;

  const nights = await listNightsToStart();
  return (
    <>
      <PageHeader title="Ready to go live" description="Nights with full, reviewed rounds. Pick one to start. Teams join with the PIN or QR code on the venue screen, one phone per team." />
      {nights.length ? (
        <ReadyNightList nights={nights} />
      ) : (
        <EmptyState
          title="No nights are ready"
          icon={EmptyLiveIcon}
          action={
            <Link href="/library" className={buttonVariants()}>
              Go to Plan
            </Link>
          }
        >
          A night appears here once every round is full and reviewed. Finish one in Plan.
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
