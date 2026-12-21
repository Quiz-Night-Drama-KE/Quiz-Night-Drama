import type { Metadata } from "next";
import { EmptyQuestionsIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { getBankOverview } from "@/features/question-bank/tagging/overviewActions";
import { hasLibraryFilters, libraryHref, parseLibraryParams } from "@/features/question-bank/libraryData/libraryParams";
import { LibraryFilters } from "@/features/question-bank/library/LibraryFilters";
import { LibraryPager } from "@/features/question-bank/library/LibraryPager";
import { LibraryQuestionList } from "@/features/question-bank/library/LibraryQuestionList";
import { LIBRARY_PAGE_SIZE, listLibraryQuestions } from "@/features/question-bank/queries";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** AI drafting and checks (with web search) can take minutes; Vercel allows up to 300 seconds. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Questions – Quiz Night Drama" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Questions({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  const { filters, page: requestedPage } = parseLibraryParams(await searchParams);
  const loaded = await Promise.all([listLibraryQuestions(filters, requestedPage), getBankOverview()]).catch((error: unknown) => {
    console.error("Couldn't load the Questions page", error);
    return null;
  });
  // A failed load shows a calm empty state with a retry, not the error page: nothing is lost.
  if (!loaded || "error" in loaded[1]) {
    return (
      <>
        <QuestionsHeader />
        <EmptyState
        title="Your questions didn’t load"
        icon={EmptyQuestionsIcon}
        action={
          <Link href={libraryHref(filters)} className={buttonVariants({ variant: "outline" })}>
            Try again
          </Link>
        }
      >
        Nothing has been lost. Try again in a moment. If it keeps happening, contact support.
        </EmptyState>
      </>
    );
  }
  const [library, overview] = loaded;
  const isFiltered = hasLibraryFilters(filters);

  // With every question archived, the page still shows the filters, so "Show archived" can bring them back.
  const archivedCount = !library.total && !isFiltered ? (await listLibraryQuestions({ archived: true }, 1).catch(() => null))?.total ?? 0 : 0;
  if (!library.total && !isFiltered && !archivedCount) {
    // The empty state's own Import button is the only one, so the header leaves it out.
    return (
      <>
        <QuestionsHeader />
        <EmptyState title="No questions yet" icon={EmptyQuestionsIcon} action={<ImportDialog />}>
        Your questions live here once you’ve played or imported a quiz. Import past quizzes from a .csv, .xlsx or .xls file and you can search them, fix out-of-date answers, and reuse them when you plan a night.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <QuestionsHeader actions={<ImportDialog variant="outline" />} />
      <LibraryFilters filters={filters} topics={overview.topics} total={library.total} />
      <div className="mt-3">
        {library.items.length ? (
          <>
            <LibraryQuestionList items={library.items} startNumber={(library.page - 1) * LIBRARY_PAGE_SIZE + 1} total={library.total} filters={filters} topics={overview.topics.map((topic) => topic.name)} />
            <LibraryPager filters={filters} page={library.page} pageCount={library.pageCount} pageSize={LIBRARY_PAGE_SIZE} total={library.total} />
          </>
        ) : (
          <p className="grid justify-items-center gap-2 rounded-md bg-ink-50 px-4 py-8 text-center text-ink-600">
            {archivedCount
              ? `All your questions are archived (${archivedCount}). Open them to restore or delete them for good.`
              : filters.archived
                ? "No archived questions match. Try other words or fewer filters."
                : "No questions match. Try other words or fewer filters."}
            <Link href={libraryHref(archivedCount ? { archived: true } : {})} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {archivedCount ? "Show archived questions" : "Clear filters"}
            </Link>
          </p>
        )}
      </div>
    </>
  );
}

function QuestionsHeader({ actions }: Readonly<{ actions?: React.ReactNode }>) {
  return <PageHeader title="Questions" description="Every question you’ve played or imported. Fix, tidy or archive them here." actions={actions} />;
}

export default function QuestionsPage({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  return (
    <Suspense
      fallback={
        <>
          <QuestionsHeader />
          <ListSkeleton />
        </>
      }
    >
      <Questions searchParams={searchParams} />
    </Suspense>
  );
}
