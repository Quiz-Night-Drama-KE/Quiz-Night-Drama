import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { FirstRunPanel } from "@/features/nights/FirstRunPanel";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { NightGrid } from "@/features/nights/NightGrid";
import { hasAnyNights, listDraftNights, listVenues } from "@/features/nights/queries";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Plan · Quiz Night Drama" };

async function Drafts() {
  const nights = await listDraftNights();
  if (!nights.length) {
    // A brand-new organization (no drafts, played or imported nights) gets the getting-started cards instead.
    if (!(await hasAnyNights())) return <FirstRunPanel venues={await listVenues()} />;
    return (
      <EmptyState title="No drafts yet"
        icon={EmptyLibraryIcon}>
        Start a new quiz night: add its details, build rounds from your past questions (or with AI), review them, then make it live.
      </EmptyState>
    );
  }
  return <NightGrid nights={nights} />;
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
      <Suspense fallback={<ListSkeleton />}>
        <Drafts />
      </Suspense>
    </>
  );
}
