import type { Metadata } from "next";
import { EmptyQuizzesIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { PastQuizBrowser } from "@/features/nights/PastQuizBrowser";
import { listPlayedNights } from "@/features/nights/queries";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Library – Quiz Night Drama" };

async function PastQuizzes() {
  const nights = await listPlayedNights({ imported: true });
  if (!nights.length) {
    return (
      <EmptyState title="Your library is empty"
        icon={EmptyQuizzesIcon}>
        Import a past quiz from MyQuiz or a .csv, .xlsx or .xls file. Its questions can then be reused when you plan.
      </EmptyState>
    );
  }
  return <PastQuizBrowser nights={nights} />;
}

export default function QuizzesPage() {
  return (
    <>
      <PageHeader title="Library" description="Quizzes you’ve imported, newest first. Their questions can be reused when you plan." actions={<ImportDialog />} />
      <Suspense fallback={<ListSkeleton />}>
        <PastQuizzes />
      </Suspense>
    </>
  );
}
