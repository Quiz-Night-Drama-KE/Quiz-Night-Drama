import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice } from "@/components/ui/feedback/notice";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import { listVenueRows } from "@/features/venues/queries";
import { VenueHeaderActions, VenueList } from "@/features/venues/VenueList";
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
      <PageHeader title="Venues" description="The places you run quizzes, so questions aren’t repeated there." actions={<VenueHeaderActions />} />
      <Suspense fallback={<ListSkeleton />}>
        <Venues />
      </Suspense>
    </>
  );
}
