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
  /** The team, whose character confirms the answer. */
  team: { avatar: number; colour: number };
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
export function QuestionCard({ question, isNewest, isOpen, clock, status, onSave, team }: Readonly<Props>) {
  // Ticks on the phone, so the answer locks the moment the clock shows 0 (the server allows 2s of grace).
  const remaining = useCountdown(clock?.secondsLeft ?? null, question.id);
  // Keep the draft controls mounted while saving; lock only once the server confirms.
  const [sent, setSent] = useState<Answer>(null);
  const answer = hasAnswer(question.myAnswer) ? question.myAnswer : status?.state === "saved" ? sent : null;
  const isLockedIn = hasAnswer(answer);
  const total = clock?.total ?? 30;
  const isRunningLow = remaining !== null && countdownTone(remaining, total) === "hurry";
  const send = (value: string | string[]) => {
    setSent(value);
    onSave(value);
  };
  return (
    <section
      id={`question-${question.id}`}
      aria-label={`Question ${question.number}`}
      className={cn(stageCard, "relative mt-10 grid gap-4 px-4 pt-14 pb-5", isNewest && "motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in-0 motion-safe:duration-500")}
    >
      {/* The clock sits on the card's top edge, like a stopwatch on the question. */}
      {isOpen && (
        <CountdownRing
          remaining={remaining}
          total={total}
          size="md"
          className={cn("absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-(length:--outline-width) ring-ink-900", isRunningLow && "motion-safe:animate-pulse")}
        />
      )}
      {isNewest && <Chip variant="button" className="absolute top-3 left-3">New question</Chip>}
      {question.isBonus && <DoublePoints />}
      <p className={cn(display, "text-center text-[1.7rem] text-balance wrap-break-word text-ink-900")}>
        {question.number}. {question.text}
      </p>
      {isLockedIn ? (
        <LockedIn question={question} answer={answer} team={team} />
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
