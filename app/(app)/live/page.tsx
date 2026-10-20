import type { Metadata } from "next";
import { EmptyLiveIcon } from "@/components/icons";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { HostControls } from "@/features/live/HostControls";
import { getRunningGame, listNightsToStart } from "@/features/live/queries";
import { StartNightButton } from "@/features/live/StartNightButton";
import { joinUrlFor } from "@/features/live/venue";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";
import { nightSummary } from "@/lib/nights/title";

export const metadata: Metadata = { title: "Go live · Quiz Night Drama" };

async function Live() {
  const game = await getRunningGame();
  if (game) return <HostControls game={game} joinUrl={await joinUrlFor(game.pin)} />;

  const nights = await listNightsToStart();
  return (
    <>
      <PageHeader title="Ready to go live" description="Nights with full, reviewed rounds. Pick one to start. Teams join with the PIN or QR code on the venue screen, one phone per team." />
      {nights.length ? (
        <ul className="grid gap-3">
          {nights.map((night) => (
            <li key={night.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink-200 bg-white p-4">
              <div>
                <h2 className="font-display text-lg font-extrabold">{night.title}</h2>
                <p className="text-sm text-ink-600">{nightSummary(night)}</p>
              </div>
              <StartNightButton nightId={night.id} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No nights are ready"
          icon={EmptyLiveIcon}
          action={
            <Link href="/library" className={buttonVariants()}>
              Go to Library
            </Link>
          }
        >
          A night appears here once every round is full and reviewed. Finish one in the Library.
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
