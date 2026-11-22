import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { NightGrid } from "@/features/nights/NightGrid";
import { getRunningGame } from "@/features/live/queries";
import { RunningGameNotice } from "@/features/live/RunningGameNotice";
import { listDraftNights, listPlayedNights, listVenues } from "@/features/nights/queries";
import { SetupChecklist } from "@/features/onboarding/SetupChecklist";
import { getSetupProgress } from "@/features/onboarding/queries";
import { shouldShowChecklist } from "@/features/onboarding/setup";
import { manageableRoles } from "@/lib/account/members";
import { getHost } from "@/lib/auth/host";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Plan – Quiz Night Drama" };

async function Drafts() {
  const [nights, game] = await Promise.all([listDraftNights(), getRunningGame()]);
  const notice = game && <RunningGameNotice gameId={game.id} title={game.title} />;
  if (!nights.length) {
    return (
      <>
        {notice}
        <EmptyState title="No drafts yet" icon={EmptyLibraryIcon}>
          Start a new quiz night: add its details, build rounds from your past questions (or with AI), review them, then go live from its card.
        </EmptyState>
      </>
    );
  }
  return (
    <>
      {notice}
      <NightGrid nights={nights} liveGameTitle={game?.title ?? null} viewKey="plan" showViewToggle />
    </>
  );
}

/** Nights already run in the app, newest first, with their questions and results. */
async function Played() {
  const nights = await listPlayedNights({ imported: false });
  if (!nights.length) return null;
  return (
    <section aria-labelledby="played-heading" className="mt-8">
      {/* Follows the same Cards / List choice as the drafts above; its own switch too, for when there are no drafts. */}
      <NightGrid
        nights={nights}
        viewKey="plan"
        showViewToggle
        heading={
          <h2 id="played-heading" className="font-display text-xl font-extrabold">
            Played
          </h2>
        }
      />
    </section>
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
        title="Plan"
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
      <Suspense fallback={<ListSkeleton />}>
        <Drafts />
      </Suspense>
      <Suspense>
        <Played />
      </Suspense>
    </>
  );
}
