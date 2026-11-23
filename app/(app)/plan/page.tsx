import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { DemoNightButton } from "@/features/nights/DemoNightButton";
import { SwitchingGuide } from "@/features/nights/SwitchingGuide";
import { QuizNightBrowser } from "@/features/nights/QuizNightBrowser";
import { getRunningGame } from "@/features/live/queries";
import { listDraftNights, listPlayedNights, listVenues } from "@/features/nights/queries";
import { SetupChecklist } from "@/features/onboarding/SetupChecklist";
import { getSetupProgress } from "@/features/onboarding/queries";
import { shouldShowChecklist } from "@/features/onboarding/setup";
import { manageableRoles } from "@/lib/account/members";
import { getHost } from "@/lib/auth/host";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Quiz nights – Quiz Night Drama" };

/** Every quiz night made in the app (drafts and played) in one list, with a filter. */
async function Nights() {
  const [drafts, played, game] = await Promise.all([listDraftNights(), listPlayedNights({ imported: false }), getRunningGame()]);
  const nights = [...drafts, ...played];
  if (!nights.length) {
    return (
      <>
        <EmptyState title="No quiz nights yet" icon={EmptyLibraryIcon} action={<DemoNightButton />}>
          Start a new quiz night: add its details, build rounds from your past questions (or with AI), review them, then go live from its card.
        </EmptyState>
      </>
    );
  }
  return (
    <>
      <QuizNightBrowser nights={nights} liveGameTitle={game?.title ?? null} />
    </>
  );
}

/** The setup checklist, until every step is done or the host hides it. */
async function Setup() {
  const [progress, host] = await Promise.all([getSetupProgress(), getHost()]);
  if (!progress || !host || !shouldShowChecklist(progress)) return null;
  return <SetupChecklist state={progress.state} venues={await listVenues()} canInvite={manageableRoles(host.role).length > 0} />;
}

async function NewNightButton() {
  return <NewNightDialog venues={await listVenues()} />;
}

export default function LibraryPage() {
  return (
    <>
      <PageHeader
        title="Quiz nights"
        description="Quiz nights you’re preparing, and the ones you’ve run. When one is ready, go live from its card."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ImportDialog variant="outline" />
            <Suspense>
              <NewNightButton />
            </Suspense>
          </div>
        }
      />
      <Suspense>
        <Setup />
      </Suspense>
      <SwitchingGuide />
      <Suspense fallback={<ListSkeleton />}>
        <Nights />
      </Suspense>
    </>
  );
}
