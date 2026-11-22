import type { Metadata } from "next";
import { EmptyQuizzesIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { PastQuizBrowser } from "@/features/nights/PastQuizBrowser";
import { listPlayedNights } from "@/features/nights/queries";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Past quizzes – Quiz Night Drama" };

async function PastQuizzes() {
  const nights = await listPlayedNights({ imported: true });
  if (!nights.length) {
    return (
      <EmptyState title="No past quizzes yet"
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
      <PageHeader title="Past quizzes" description="Your library of imported quizzes, newest first. Their questions can be reused when you plan." actions={<ImportDialog />} />
      <Suspense fallback={<ListSkeleton />}>
        <PastQuizzes />
      </Suspense>
    </>
  );
}
