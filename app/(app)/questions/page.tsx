import type { Metadata } from "next";
import { EmptyQuestionsIcon } from "@/components/icons";
import { Suspense } from "react";
import { ImportDialog } from "@/features/import/ImportDialog";
import { getBankOverview } from "@/features/question-bank/tagging/overviewActions";
import { libraryHref, parseLibraryParams } from "@/features/question-bank/libraryData/libraryParams";
import { LibraryFilters } from "@/features/question-bank/library/LibraryFilters";
import { Pagination } from "@/components/ui/navigation/pagination";
import { LibraryQuestionList } from "@/features/question-bank/library/LibraryQuestionList";
import { countLibraryViews, LIBRARY_PAGE_SIZE, listLibraryQuestions } from "@/features/question-bank/queries";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/** AI drafting and checks (with web search) can take minutes; Vercel allows up to 300 seconds. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Questions – Quiz Night Drama" };

/** Whether search or a Filters choice narrows the view (the tab alone doesn't). */
const isNarrowed = (filters: { keyword?: string; topic?: string; type?: string; difficulty?: string }) => !!(filters.keyword || filters.topic || filters.type || filters.difficulty);

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Questions({ searchParams }: Readonly<{ searchParams: SearchParams }>) {
  const { filters, page: requestedPage } = parseLibraryParams(await searchParams);
  const loaded = await Promise.all([listLibraryQuestions(filters, requestedPage), getBankOverview(), countLibraryViews()]).catch((error: unknown) => {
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
  const [library, overview, counts] = loaded;
  const archivedCount = counts.archived;

  // With every question archived, the page still shows its tabs, so Archived can bring them back.
  if (!counts.all && !archivedCount) {
    // The empty state's own Import button is the only one, so the header leaves it out.
    return (
      <>
        <QuestionsHeader />
        <EmptyState title="No questions yet" icon={EmptyQuestionsIcon} teammates={[{ avatar: 14, colour: 6 }, { avatar: 8, colour: 1 }]} action={<ImportDialog />} note="Setup step 2 of 4">
        Import past quizzes (.csv, .xlsx or .xls) to search, fix and reuse them.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <QuestionsHeader actions={<ImportDialog variant="outline" />} />
      <LibraryFilters filters={filters} topics={overview.topics} total={library.total} counts={counts} />
      <div className="mt-3">
        {library.items.length ? (
          <>
            <LibraryQuestionList items={library.items} total={library.total} filters={filters} topics={overview.topics.map((topic) => topic.name)} />
            <div className="mt-2">
              <Pagination
                label="questions"
                page={library.page}
                pageCount={library.pageCount}
                first={(library.page - 1) * LIBRARY_PAGE_SIZE + 1}
                last={Math.min(library.page * LIBRARY_PAGE_SIZE, library.total)}
                total={library.total}
                hrefs={{
                  previous: library.page > 1 ? libraryHref(filters, library.page - 1) : null,
                  next: library.page < library.pageCount ? libraryHref(filters, library.page + 1) : null,
                }}
              />
            </div>
          </>
        ) : (
          <p className="grid justify-items-center gap-2 rounded-md bg-ink-50 px-4 py-8 text-center text-ink-600">
            {!counts.all && !filters.archived
              ? `All your questions are archived (${archivedCount}). Open Archived to restore or delete them for good.`
              : filters.outOfDate && !isNarrowed(filters)
                ? "Nothing looks out of date right now."
                : filters.archived
                  ? "No archived questions match. Try other words or fewer filters."
                  : "No questions match. Try other words or fewer filters."}
            <Link href={libraryHref(!counts.all && !filters.archived ? { archived: true } : { archived: filters.archived, outOfDate: filters.outOfDate })} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {!counts.all && !filters.archived ? "Show archived questions" : "Clear filters"}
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
