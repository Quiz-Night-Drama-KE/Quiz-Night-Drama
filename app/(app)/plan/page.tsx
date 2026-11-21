import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { NightGrid } from "@/features/nights/NightGrid";
import { listDraftNights, listVenues } from "@/features/nights/queries";
import { SetupChecklist } from "@/features/onboarding/SetupChecklist";
import { getSetupProgress } from "@/features/onboarding/queries";
import { shouldShowChecklist } from "@/features/onboarding/setup";
import { manageableRoles } from "@/lib/account/members";
import { getHost } from "@/lib/auth/host";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Plan · Quiz Night Drama" };

async function Drafts() {
  const nights = await listDraftNights();
  if (!nights.length) {
    return (
      <EmptyState title="No drafts yet"
        icon={EmptyLibraryIcon}>
        Start a new quiz night: add its details, build rounds from your past questions (or with AI), review them, then make it live.
      </EmptyState>
    );
  }
  return <NightGrid nights={nights} />;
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
        description="Quiz nights you’re preparing. Finish one, then go live."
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
    </>
  );
}
