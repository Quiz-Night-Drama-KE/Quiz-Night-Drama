import Link from "next/link";
import { ChevronLeftIcon, EmptyQuestionsIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { PastQuizHeader } from "./PastQuizHeader";
import { QuizQuestionList } from "./QuizQuestionList";
import type { PastQuiz } from "./queries";

/** A played night's questions and results, imported or run in the app; both are listed under Nights. */
export function PastQuizView({ quiz }: Readonly<{ quiz: PastQuiz }>) {
  return (
    <>
      <Link href="/nights" className="-ml-2 mb-2 inline-flex min-h-11 w-fit items-center gap-1 rounded-pill px-2 text-sm font-bold hover:bg-ink-100">
        <ChevronLeftIcon aria-hidden className="size-4" />
        Nights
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
