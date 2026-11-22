import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { PastQuizView } from "@/features/quiz/PastQuizView";
import { getPastQuiz } from "@/features/quiz/queries";
import { ListSkeleton } from "@/features/shell/PageHeader";

export const metadata: Metadata = { title: "Quiz – Quiz Night Drama" };

type Params = Promise<{ nightId: string }>;

async function PastQuizPage({ params }: Readonly<{ params: Params }>) {
  const { nightId } = await params;
  if (!z.uuid().safeParse(nightId).success) notFound();

  const quiz = await getPastQuiz(nightId);
  if (!quiz) notFound();
  // Past quizzes is the library of imported quizzes; nights run in the app belong to Plan.
  if (!quiz.imported) redirect(`/plan/${quiz.id}`);
  return <PastQuizView quiz={quiz} />;
}

export default function Page({ params }: Readonly<{ params: Params }>) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <PastQuizPage params={params} />
    </Suspense>
  );
}
