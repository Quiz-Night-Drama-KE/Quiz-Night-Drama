import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon, EmptyQuestionsIcon, MapPinIcon } from "@/components/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { Chip } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { DateTile } from "@/features/nights/NightCard";
import { DeleteQuizButton } from "@/features/quiz/DeleteQuizButton";
import { QuizQuestionList } from "@/features/quiz/QuizQuestionList";
import { getPastQuiz, QUESTIONS_PER_PAGE } from "@/features/quiz/queries";
import { EmptyState, ListSkeleton } from "@/features/shell/PageHeader";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Quiz · Trivia Night" };

type Params = Promise<{ nightId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function PastQuizPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ nightId }, { page: pageParam }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(nightId).success) notFound();
  const requestedPage = Number.parseInt(typeof pageParam === "string" ? pageParam : "1", 10) || 1;

  const quiz = await getPastQuiz(nightId, requestedPage);
  if (!quiz) notFound();

  const first = (quiz.page - 1) * QUESTIONS_PER_PAGE + 1;
  const last = first + quiz.questions.length - 1;
  const pageLink = (page: number) => (page === 1 ? `/quizzes/${quiz.id}` : `/quizzes/${quiz.id}?page=${page}`);
  const pagerLink = (page: number, label: React.ReactNode, isDisabled: boolean, rel: string) =>
    isDisabled ? (
      <span aria-disabled className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-45")}>
        {label}
      </span>
    ) : (
      <Link href={pageLink(page)} rel={rel} className={buttonVariants({ variant: "outline", size: "sm" })}>
        {label}
      </Link>
    );

  const { summary } = quiz;
  const measured = summary.difficulty.easy + summary.difficulty.medium + summary.difficulty.hard;

  return (
    <>
      <Link href="/quizzes" className="-ml-2 mb-2 inline-flex w-fit items-center gap-1 rounded-pill px-2 py-1 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        Quizzes
      </Link>
      <header className="mb-5 grid gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <DateTile dateIso={quiz.nightDate} />
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[1.65rem] leading-tight font-extrabold tracking-[-0.01em] min-[860px]:text-[2rem]">{quiz.title}</h1>
                {quiz.imported && <Chip variant="outline">Imported</Chip>}
              </div>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-ink-600">
                <span className="flex items-center gap-1.5">
                  <CalendarIcon aria-hidden className="size-4" />
                  {formatLongDate(quiz.nightDate)}
                </span>
                {!quiz.imported && quiz.venue && (
                  <span className="flex items-center gap-1.5">
                    <MapPinIcon aria-hidden className="size-4" />
                    {quiz.venue}
                  </span>
                )}
              </p>
            </div>
          </div>
          <DeleteQuizButton nightId={quiz.id} title={quiz.title} questionCount={quiz.questionCount} />
        </div>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-ink-200 bg-ink-200 min-[700px]:grid-cols-4">
          <Stat label="Questions" value={String(quiz.questionCount)} />
          <Stat label="Players" value={summary.players ? String(summary.players) : "–"} />
          <Stat label="Answered right" value={summary.percentCorrect === null ? "–" : `${summary.percentCorrect}%`} />
          <div className="grid gap-1.5 bg-white px-4 py-3">
            <dt className="text-sm text-ink-600">Difficulty</dt>
            <dd>
              {measured ? (
                <span className="flex flex-wrap gap-1">
                  {summary.difficulty.easy > 0 && <Chip variant="success">{summary.difficulty.easy} easy</Chip>}
                  {summary.difficulty.medium > 0 && <Chip variant="warning">{summary.difficulty.medium} medium</Chip>}
                  {summary.difficulty.hard > 0 && <Chip variant="destructive">{summary.difficulty.hard} hard</Chip>}
                </span>
              ) : (
                <span className="text-sm text-ink-600">Not enough results yet</span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {quiz.questions.length ? (
        <>
          <QuizQuestionList nightId={quiz.id} questions={quiz.questions} />
          {quiz.pageCount > 1 && (
            <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm text-ink-600">
                Showing {first} to {last} of {quiz.questionCount}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {pagerLink(
                  quiz.page - 1,
                  <>
                    <ChevronLeftIcon aria-hidden />
                    Previous
                  </>,
                  quiz.page <= 1,
                  "prev",
                )}
                <span className="text-sm" aria-current="page">
                  Page {quiz.page} of {quiz.pageCount}
                </span>
                {pagerLink(
                  quiz.page + 1,
                  <>
                    Next
                    <ChevronRightIcon aria-hidden />
                  </>,
                  quiz.page >= quiz.pageCount,
                  "next",
                )}
              </div>
            </nav>
          )}
        </>
      ) : (
        <EmptyState title="No questions"
        icon={EmptyQuestionsIcon}>This quiz has no questions saved.</EmptyState>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5 bg-white px-4 py-3">
      <dt className="text-sm text-ink-600">{label}</dt>
      <dd className="font-display text-2xl font-extrabold text-ink-900 tabular-nums">{value}</dd>
    </div>
  );
}

export default function Page({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PastQuizPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
