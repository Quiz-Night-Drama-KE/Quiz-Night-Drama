import { useState } from "react";
import { LockIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { CountdownRing } from "@/features/live/timing/CountdownRing";
import { useCountdown } from "@/features/live/timing/useCountdown";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { AnswerControl } from "../answers/AnswerControl";
import { SaveStatus, type Status } from "../answers/SaveStatus";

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

type Answer = CurrentQuestion["myAnswer"];

/** Whether there's an answer at all: a music answer is ["song", "artist"] with either part maybe "". */
function hasAnswer(answer: Answer): answer is string | string[] {
  if (answer === null) return false;
  return Array.isArray(answer) ? answer.some((part) => part.trim() !== "") : answer.trim() !== "";
}

function describe(answer: Answer): string {
  if (!hasAnswer(answer)) return "No answer";
  return Array.isArray(answer) ? answer.filter((part) => part.trim() !== "").join(", ") : answer;
}

/** One open question on the phone, with its answer control and save feedback. */
export function QuestionCard({ question, isNewest, isOpen, clock, status, onSave }: Readonly<Props>) {
  // Ticks on the phone, so the answer locks the moment the clock shows 0 (the server allows 2s of grace).
  const remaining = useCountdown(clock?.secondsLeft ?? null, question.id);
  // Keep the draft controls mounted while saving; lock only once the server confirms.
  const [sent, setSent] = useState<Answer>(null);
  const isCheckin = question.type === "info";
  const answer = hasAnswer(question.myAnswer) ? question.myAnswer : status?.state === "saved" ? sent : null;
  const isLockedIn = !isCheckin && hasAnswer(answer);
  const send = (value: string | string[]) => {
    setSent(value);
    onSave(value);
  };
  return (
    <section
      id={`question-${question.id}`}
      aria-label={question.number ? `Question ${question.number}` : question.text}
      className={cn("grid gap-2.5 rounded-md border border-ink-200 bg-white px-3.5 py-3", isNewest && "border-indigo-700 shadow-[inset_0_0_0_1px_var(--indigo-700)]")}
    >
      {(isNewest || (isOpen && remaining !== null)) && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {isNewest && (
            <Chip variant="button" className="animate-in fade-in-0 zoom-in-95">
              New question
            </Chip>
          )}
          {isOpen && <CountdownRing remaining={remaining} total={clock?.total ?? 30} size="sm" className="ms-auto" />}
        </div>
      )}
      {question.isBonus && <Chip variant="warning" className="justify-self-start">Double points!</Chip>}
      <p className="font-bold break-words">
        {question.number ? `${question.number}. ` : ""}
        {question.text}
      </p>
      {isOpen && (remaining !== 0 || status?.state === "saving") && !isLockedIn ? (
        <>
          <AnswerControl question={question} onSave={send} disabled={status?.state === "saving"} />
          <SaveStatus status={status} />
        </>
      ) : (
        <>
          <p className="flex items-center gap-2 text-sm text-ink-600">
            <LockIcon aria-hidden className="size-4 shrink-0" />
            <span className="min-w-0 break-words">
              {isLockedIn ? "Locked in. " : isOpen ? "Time’s up. " : "Locked. "}Your answer: <b className="text-ink-900">{describe(isLockedIn ? answer : question.myAnswer)}</b>
            </span>
          </p>
          {isLockedIn && <SaveStatus status={status} />}
        </>
      )}
    </section>
  );
}
