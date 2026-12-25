import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { QuizNightBrowser } from "@/features/nights/list/QuizNightBrowser";
import { runningGameTitle } from "@/features/live/queries";
import { listDraftNights, listPlayedNights, listVenues } from "@/features/nights/queries";
import { NewNightDialog } from "@/features/nights/create/NewNightDialog";
import { AddVenueButton } from "@/features/venues/VenueList";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";

/** AI drafting and checks (with web search) can take minutes; Vercel allows up to 300 seconds. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Nights – Quiz Night Drama" };

/** Every quiz night in one list: upcoming (drafts), live and past, whether run in the app or imported. */
async function Nights() {
  const [drafts, played, running, venues] = await Promise.all([listDraftNights(), listPlayedNights(), runningGameTitle(), listVenues()]);
  const nights = [...drafts, ...played];
  // A night needs a venue, so with none saved the first step is adding one, not a form that can't be finished.
  const hasVenue = venues.length > 0;
  if (!nights.length) {
    // The empty state's own button is the only one, so the header leaves it out.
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
      <QuizNightBrowser nights={nights} liveGameTitle={running?.title ?? null} venues={venues} />
    </>
  );
}

function NightsHeader({ actions }: Readonly<{ actions?: React.ReactNode }>) {
  return <PageHeader title="Nights" description="Every quiz night: coming up, live and past." actions={actions} />;
}

export default function NightsPage() {
  return (
    <Suspense
      fallback={
        <>
          <NightsHeader />
          <ListSkeleton />
        </>
      }
    >
      <Nights />
    </Suspense>
  );
}
