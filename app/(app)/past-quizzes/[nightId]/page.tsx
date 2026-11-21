import { ChevronLeftIcon, EmptyQuestionsIcon } from "@/components/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PastQuizHeader } from "@/features/quiz/PastQuizHeader";
import { QuizPager } from "@/features/quiz/QuizPager";
import { QuizQuestionList } from "@/features/quiz/QuizQuestionList";
import { getPastQuiz, QUESTIONS_PER_PAGE } from "@/features/quiz/queries";
import { EmptyState, ListSkeleton } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Quiz – Quiz Night Drama" };

type Params = Promise<{ nightId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function PastQuizPage({ params, searchParams }: Readonly<{ params: Params; searchParams: SearchParams }>) {
  const [{ nightId }, { page: pageParam }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(nightId).success) notFound();
  const requestedPage = Number.parseInt(typeof pageParam === "string" ? pageParam : "1", 10) || 1;

  const quiz = await getPastQuiz(nightId, requestedPage);
  if (!quiz) notFound();

  const first = (quiz.page - 1) * QUESTIONS_PER_PAGE + 1;
  const last = first + quiz.questions.length - 1;

  return (
    <>
      <Link href="/past-quizzes" className="-ml-2 mb-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        Past quizzes
      </Link>
      <PastQuizHeader quiz={quiz} />

      {quiz.questions.length ? (
        <>
          <QuizQuestionList nightId={quiz.id} questions={quiz.questions} />
          {quiz.pageCount > 1 && <QuizPager quizId={quiz.id} page={quiz.page} pageCount={quiz.pageCount} first={first} last={last} total={quiz.questionCount} />}
        </>
      ) : (
        <EmptyState title="No questions" icon={EmptyQuestionsIcon}>
          This quiz has no questions saved.
        </EmptyState>
      )}
    </>
  );
}

export default function Page({ params, searchParams }: Readonly<{ params: Params; searchParams: SearchParams }>) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PastQuizPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}
