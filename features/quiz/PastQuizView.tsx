import Link from "next/link";
import { ChevronLeftIcon, EmptyQuestionsIcon } from "@/components/icons";
import { EmptyState } from "@/features/shell/PageHeader";
import { PastQuizHeader } from "./PastQuizHeader";
import { QuizQuestionList } from "./QuizQuestionList";
import type { PastQuiz } from "./queries";

/**
 * A played night's questions and results. Imported quizzes live in Past quizzes (the library);
 * nights created and run in the app stay in Plan. The back link returns to the right one.
 */
export function PastQuizView({ quiz }: Readonly<{ quiz: PastQuiz }>) {
  const back = quiz.imported ? { href: "/past-quizzes", label: "Library" } : { href: "/plan", label: "Quiz nights" };
  return (
    <>
      <Link href={back.href} className="-ml-2 mb-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        {back.label}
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
