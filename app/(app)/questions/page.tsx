import type { Metadata } from "next";
import { EmptyQuestionsIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { getBankOverview } from "@/features/question-bank/overviewActions";
import { hasLibraryFilters, libraryHref, parseLibraryParams } from "@/features/question-bank/libraryParams";
import { LibraryFilters } from "@/features/question-bank/LibraryFilters";
import { LibraryNotices } from "@/features/question-bank/LibraryNotices";
import { LibraryPager } from "@/features/question-bank/LibraryPager";
import { LibraryQuestionList } from "@/features/question-bank/LibraryQuestionList";
import { LIBRARY_PAGE_SIZE, listLibraryQuestions } from "@/features/question-bank/queries";
import { PageTip } from "@/features/onboarding/PageTip";
import { EmptyState, ListSkeleton, PageHeader } from "@/features/shell/PageHeader";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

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
    );
  }
  const [library, overview] = loaded;
  const isFiltered = hasLibraryFilters(filters);

  if (!library.total && !isFiltered) {
    return (
      <EmptyState title="No questions yet" icon={EmptyQuestionsIcon} action={<ImportDialog />}>
        Your questions live here once you’ve played or imported a quiz. Import past quizzes from a .csv, .xlsx or .xls file and you can search them, fix out-of-date answers, and reuse them when you plan a night.
      </EmptyState>
    );
  }

  return (
    <>
      <LibraryNotices untagged={overview.untagged} unchecked={overview.unchecked} />
      <LibraryFilters filters={filters} topics={overview.topics} total={library.total} />
      <div className="mt-3">
        {library.items.length ? (
          <>
            <LibraryQuestionList items={library.items} topics={overview.topics.map((topic) => topic.name)} />
            <LibraryPager filters={filters} page={library.page} pageCount={library.pageCount} pageSize={LIBRARY_PAGE_SIZE} total={library.total} />
          </>
        ) : (
          <p className="grid justify-items-center gap-2 rounded-md bg-ink-50 px-4 py-8 text-center text-ink-600">
            {filters.archived ? "No archived questions match. Try other words or fewer filters." : "No questions match. Try other words or fewer filters."}
            <Link href={libraryHref({})} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Clear filters
            </Link>
          </p>
        )}
      </div>
    </>
  );
}

export default function QuestionsPage({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  return (
    <>
      <PageHeader
        title="Questions"
        description="Every question from the quizzes you’ve played or imported. Fix, tidy or archive them here; they’re the first place to look when you fill a round."
        actions={<ImportDialog variant="outline" />}
      />
      <PageTip id="questions" title="Your question bank">
        Questions you play or import land here. When you fill a round, pick from them; any already asked at that night’s venue are left out.
      </PageTip>
      <Suspense fallback={<ListSkeleton />}>
        <Questions searchParams={searchParams} />
      </Suspense>
    </>
  );
}
