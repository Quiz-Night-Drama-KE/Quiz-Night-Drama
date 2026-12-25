import { useState } from "react";
import { SparklesIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { CountdownRing, countdownTone } from "@/features/live/timing/CountdownRing";
import { useCountdown } from "@/features/live/timing/useCountdown";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { AnswerControl } from "../answers/AnswerControl";
import { SaveStatus, type Status } from "../answers/SaveStatus";
import { display, stageCard } from "../playStyles";
import { LockedIn, TimeUp } from "./LockedIn";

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

function DoublePoints() {
  return (
    <p className="flex items-center justify-center gap-2 rounded-md bg-butter-400 px-3 py-2 font-display text-xl font-extrabold text-ink-900 motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:duration-300">
      <SparklesIcon aria-hidden className="size-6" /> Double points!
    </p>
  );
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
  const total = clock?.total ?? 30;
  const isRunningLow = remaining !== null && countdownTone(remaining, total) === "hurry";
  const send = (value: string | string[]) => {
    setSent(value);
    onSave(value);
  };
  return (
    <section
      id={`question-${question.id}`}
      aria-label={question.number ? `Question ${question.number}` : question.text}
      className={cn(stageCard, "grid gap-3 px-4 py-4", isNewest && "motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in-0 motion-safe:duration-500")}
    >
      {(isNewest || (isOpen && remaining !== null)) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {isNewest && <Chip variant="button">New question</Chip>}
          {isOpen && (
            <CountdownRing
              remaining={remaining}
              total={total}
              size="md"
              className={cn("ms-auto", isRunningLow && "motion-safe:animate-pulse")}
            />
          )}
        </div>
      )}
      {question.isBonus && <DoublePoints />}
      <p className={cn(display, "text-[1.6rem] wrap-break-word text-ink-900")}>
        {question.number ? `${question.number}. ` : ""}
        {question.text}
      </p>
      {isLockedIn ? (
        <LockedIn question={question} answer={answer} />
      ) : isOpen && (remaining !== 0 || status?.state === "saving") ? (
        <>
          <AnswerControl question={question} onSave={send} disabled={status?.state === "saving"} />
          <SaveStatus status={status} />
        </>
      ) : (
        <TimeUp question={question} answer={question.myAnswer} />
      )}
    </section>
  );
}
