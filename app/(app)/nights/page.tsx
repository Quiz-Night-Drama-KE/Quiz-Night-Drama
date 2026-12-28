import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { QuizNightBrowser } from "@/features/nights/list/QuizNightBrowser";
import { runningGameTitle } from "@/features/live/queries";
import { listDraftNights, listPastNightYears, listPastNights, listVenues } from "@/features/nights/queries";
import { NewNightDialog } from "@/features/nights/create/NewNightDialog";
import { AddVenueButton } from "@/features/venues/VenueList";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { parseNightsParams } from "@/features/nights/list/nightsParams";
import { PageHeader } from "@/features/shell/PageHeader";

export const maxDuration = 300;

export const metadata: Metadata = { title: "Nights – Quiz Night Drama" };

async function Nights({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  const { filters, page, isPastTab } = parseNightsParams(await searchParams);
  const [drafts, past, years, running, venues] = await Promise.all([listDraftNights(), listPastNights(filters, page), listPastNightYears(), runningGameTitle(), listVenues()]);
  const hasNoNights = !drafts.length && !past.total && !filters.query.trim() && !filters.venue && !filters.dates.from && !filters.dates.to;
  const hasVenue = venues.length > 0;
  if (hasNoNights) {
    return (
      <>
      <NightsHeader />
      <EmptyState
        title="No quiz nights yet"
        icon={EmptyLibraryIcon}
        teammates={[{ avatar: 3, colour: 0 }, { avatar: 11, colour: 3 }]}
        action={hasVenue ? <NewNightDialog venues={venues} /> : <AddVenueButton />}
        note={hasVenue ? "Setup step 4 of 4" : "Add a venue first, then plan the night"}
      >
        Add your first night, then go live from its card when the teams arrive.
      </EmptyState>
      </>
    );
  }
  return (
    <>
      <NightsHeader actions={hasVenue ? <NewNightDialog venues={venues} /> : <AddVenueButton />} />
      <QuizNightBrowser nights={drafts} past={past} initialFilters={filters} startOnPast={isPastTab} years={years} liveGameTitle={running?.title ?? null} venues={venues} />
    </>
  );
}

function NightsHeader({ actions }: Readonly<{ actions?: React.ReactNode }>) {
  return <PageHeader title="Nights" description="Every quiz night: coming up, live and past." actions={actions} />;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function NightsPage({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  return (
    <Suspense
      fallback={
        <>
          <NightsHeader />
          <ListSkeleton />
        </>
      }
    >
      <Nights searchParams={searchParams} />
    </Suspense>
  );
}
