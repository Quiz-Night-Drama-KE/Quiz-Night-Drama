import { LockIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { CountdownRing } from "@/features/live/CountdownRing";
import { useCountdown } from "@/features/live/useCountdown";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { AnswerControl } from "./AnswerControl";
import { SaveStatus, type Status } from "./SaveStatus";

type Props = {
  question: CurrentQuestion;
  isNewest: boolean;
  /** The question being asked now (the last one shown): the only one teams can still answer. */
  isOpen: boolean;
  /** Its clock: the answer locks when it runs out. */
  clock?: { secondsLeft: number | null; total: number };
  status?: Status;
  onSave: (value: string | string[]) => void;
};

function savedAnswer(answer: CurrentQuestion["myAnswer"]): string {
  if (answer === null || answer.length === 0) return "No answer";
  return Array.isArray(answer) ? answer.join(", ") : answer;
}

/** One open question on the phone, with its answer control and save feedback. */
export function QuestionCard({ question, isNewest, isOpen, clock, status, onSave }: Readonly<Props>) {
  // Ticks on the phone, so the answer locks the moment the clock shows 0 (the server allows 2s of grace).
  const remaining = useCountdown(clock?.secondsLeft ?? null, question.id);
  return (
    <section
      id={`question-${question.id}`}
      aria-label={question.number ? `Question ${question.number}` : question.text}
      className={cn("grid gap-2.5 rounded-md border border-ink-200 bg-white px-3.5 py-3", isNewest && "border-indigo-700 shadow-[inset_0_0_0_1px_var(--indigo-700)]")}
    >
      {(isNewest || (isOpen && remaining !== null)) && (
        <div className="flex items-center justify-between gap-3">
          {isNewest && (
            <Chip variant="button" className="animate-in fade-in-0 zoom-in-95">
              New question
            </Chip>
          )}
          {isOpen && <CountdownRing remaining={remaining} total={clock?.total ?? 30} size="sm" className="ms-auto" />}
        </div>
      )}
      <p className="font-bold">
        {question.number ? `${question.number}. ` : ""}
        {question.text}
      </p>
      {isOpen && remaining !== 0 ? (
        <>
          <AnswerControl question={question} onSave={onSave} />
          <SaveStatus status={status} />
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-ink-600">
          <LockIcon aria-hidden className="size-4 shrink-0" />
          <span>
            {isOpen ? "Time’s up. " : "Locked. "}Your answer: <b className="text-ink-900">{savedAnswer(question.myAnswer)}</b>
          </span>
        </p>
      )}
    </section>
  );
}
