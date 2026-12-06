import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { PageTip } from "@/features/onboarding/PageTip";
import { ListSkeleton, PageHeader } from "@/features/shell/PageHeader";
import { listVenueRows } from "@/features/venues/queries";
import { AddVenueButton, VenueList } from "@/features/venues/VenueList";
import { getHost } from "@/lib/auth/host";

export const metadata: Metadata = { title: "Venues – Quiz Night Drama" };

async function Venues() {
  await connection();
  const host = await getHost();
  if (!host) redirect("/login");
  const venues = await listVenueRows();
  if (!venues) return <Notice tone="danger" role="alert">The list of venues couldn’t be loaded. Refresh to try again.</Notice>;
  return <VenueList venues={venues} />;
}

export default function VenuesPage() {
  return (
    <>
      <PageHeader title="Venues" description="The places you run quizzes. Pick one when you plan a night, so questions already asked there aren’t repeated." actions={<AddVenueButton />} />
      <PageTip id="venues" title="At the venue">
        When you go live, open the venue screen on the pub’s TV. It shows the questions, the countdown and the leaderboard, and the venue remembers which questions it has already heard.
      </PageTip>
      <Suspense fallback={<ListSkeleton />}>
        <Venues />
      </Suspense>
    </>
  );
}
