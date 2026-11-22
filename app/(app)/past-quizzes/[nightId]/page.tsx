import { ChevronLeftIcon, EmptyQuestionsIcon } from "@/components/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PastQuizHeader } from "@/features/quiz/PastQuizHeader";
import { QuizQuestionList } from "@/features/quiz/QuizQuestionList";
import { getPastQuiz } from "@/features/quiz/queries";
import { EmptyState, ListSkeleton } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Quiz – Quiz Night Drama" };

type Params = Promise<{ nightId: string }>;

async function PastQuizPage({ params }: Readonly<{ params: Params }>) {
  const { nightId } = await params;
  if (!z.uuid().safeParse(nightId).success) notFound();

  const quiz = await getPastQuiz(nightId);
  if (!quiz) notFound();


  return (
    <>
      <Link href="/past-quizzes" className="-ml-2 mb-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        Past quizzes
      </Link>
      <PastQuizHeader quiz={quiz} />

      {quiz.questions.length ? (
        <QuizQuestionList nightId={quiz.id} questions={quiz.questions} />
      ) : (
        <EmptyState title="No questions" icon={EmptyQuestionsIcon}>
          This quiz has no questions saved.
        </EmptyState>
      )}
    </>
  );
}

export default function Page({ params }: Readonly<{ params: Params }>) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PastQuizPage params={params} />
    </Suspense>
  );
}
