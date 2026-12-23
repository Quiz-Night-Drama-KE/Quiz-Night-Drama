import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HostControls } from "@/features/live/host/HostControls";
import { getRunningGame } from "@/features/live/queries";
import { joinUrlFor } from "@/features/live/venueView/venue";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";

export const metadata: Metadata = { title: "Live game – Quiz Night Drama" };

async function RunningGame() {
  // A night that just ended on its winner stays here, with its podium; any other ended night goes back to Nights.
  const game = await getRunningGame({ recentWinner: true });
  if (!game) redirect("/nights");
  return <HostControls game={game} joinUrl={await joinUrlFor(game.pin)} />;
}

export default function LiveGamePage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <RunningGame />
    </Suspense>
  );
}
