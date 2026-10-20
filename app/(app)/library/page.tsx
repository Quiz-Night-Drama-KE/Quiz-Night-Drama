import type { Metadata } from "next";
import { EmptyLibraryIcon } from "@/components/icons";
import { Suspense } from "react";
import { NewNightDialog } from "@/features/nights/NewNightDialog";
import { NightGrid } from "@/features/nights/NightCard";
import { listDraftNights, listVenues } from "@/features/nights/queries";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Plan · Quiz Night Drama" };

async function Drafts() {
  const nights = await listDraftNights();
  if (!nights.length) {
    return (
      <EmptyState title="No drafts yet"
        icon={EmptyLibraryIcon}>
        Start a new quiz night: add its details, build rounds with AI or by hand, review the questions, then make it live.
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
          <Suspense>
            <NewNightButton />
          </Suspense>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <Drafts />
      </Suspense>
    </>
  );
}
