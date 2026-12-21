import { CheckIcon, XIcon } from "@/components/icons";
import type { QuestionOutcome } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";

/** How a team did on one question: a tick, a cross, a half or a dash. */
export function ResultMark({ result, isScreen }: Readonly<{ result: QuestionOutcome; isScreen: boolean }>) {
  const size = isScreen ? "size-[clamp(1.6rem,min(2.4vw,3.84vh),2.2rem)]" : "size-6";
  const icon = isScreen ? "size-[60%]" : "size-3.5";
  if (result === "none") {
    return (
      <span className="text-(--result-muted)">
        <span aria-hidden>–</span>
        <span className="sr-only">no answer</span>
      </span>
    );
  }
  if (result === "partial") {
    return (
      <span className={cn("inline-grid place-items-center rounded-full bg-warning-bg font-display font-extrabold text-warning", size, isScreen ? "text-[clamp(0.8rem,min(1.2vw,1.92vh),1.1rem)]" : "text-[0.7rem]")}>
        <span aria-hidden>½</span>
        <span className="sr-only">partly right</span>
      </span>
    );
  }
  const isCorrect = result === "correct";
  return (
    <span
      className={cn(
        "inline-grid place-items-center rounded-full",
        size,
        isCorrect ? "bg-success-bg text-success" : "bg-danger-bg text-danger",
      )}
    >
      {isCorrect ? <CheckIcon aria-hidden className={icon} /> : <XIcon aria-hidden className={icon} />}
      <span className="sr-only">{isCorrect ? "correct" : "wrong"}</span>
    </span>
  );
}
