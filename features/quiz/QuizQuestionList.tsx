import { CheckIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import type { Difficulty } from "@/lib/questions/difficulty";
import { AnswerText } from "@/features/questions/OrderedAnswer";
import { describeAnswer } from "@/lib/questions/storage";
import type { Question } from "@/lib/questions/types";

type QuizQuestion = { id: string; number: number; question: Question | null; difficulty?: { level: Difficulty; percentCorrect: number } | null };

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const DIFFICULTY_CHIP = { easy: "success", medium: "warning", hard: "destructive" } as const;

type AnswerSummaryProps = { question: Question };

/** The correct answer as it was played. A played night is the record, so it can't be edited here. */
function AnswerSummary({ question }: Readonly<AnswerSummaryProps>) {
  if (question.type === "info") {
    return <p className="text-[0.92rem] text-ink-600">Info slide, not scored</p>;
  }
  return (
    <div className="flex">
      <p className="flex min-w-0 items-center gap-1.5 rounded-md bg-success-bg px-2.5 py-1.5 text-[0.92rem] text-success">
        <CheckIcon aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">Answer: </span>
        <b className="min-w-0"><AnswerText text={describeAnswer(question)} /></b>
      </p>
    </div>
  );
}

function QuestionItem({ item }: Readonly<{ item: QuizQuestion }>) {
  const { question } = item;

  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-3.5 border-b border-ink-200 px-4 py-4 last:border-b-0 min-[860px]:px-5">
      <span
        aria-hidden
        className="mt-0.5 grid size-8 place-items-center rounded-full bg-pink-500 font-display text-sm font-extrabold text-indigo-700 shadow-[0_0_0_2px_var(--white),0_0_0_3.5px_var(--indigo-700)]"
      >
        {item.number}
      </span>
      <div className="grid min-w-0 gap-2">
        {!question ? (
          <p className="text-ink-600">This question couldn’t be read.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
              <p className="min-w-0 flex-1 basis-80 font-bold">
                <span className="sr-only">Question {item.number}: </span>
                {question.text}
              </p>
              <span className="flex flex-wrap items-center gap-1.5">
                <QuestionTypeChip type={question.type} />
                {item.difficulty && (
                  <Chip variant={DIFFICULTY_CHIP[item.difficulty.level]} title={`${item.difficulty.percentCorrect}% got it right`}>
                    {DIFFICULTY_LABEL[item.difficulty.level]}, {item.difficulty.percentCorrect}% correct
                  </Chip>
                )}
              </span>
            </div>
            <AnswerSummary question={question} />
          </>
        )}
      </div>
    </li>
  );
}

/**
 * Every question of a played or imported night in order, read only: the night is the record of what was asked.
 * Imports don't record the original rounds, so none are guessed.
 */
export function QuizQuestionList({ questions }: Readonly<{ questions: QuizQuestion[] }>) {
  return (
    <ol aria-label="Questions" className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      {questions.map((item) => (
        <QuestionItem key={item.id} item={item} />
      ))}
    </ol>
  );
}
