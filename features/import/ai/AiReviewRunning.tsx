import { CheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Progress } from "@/components/ui/feedback/progress";
import { cn } from "@/lib/utils";
import type { AiStep } from "./useAiReview";

/**
 * The only thing on the Review step while AI works: a checklist of what it's doing, each step with its count,
 * and one bar for the whole job. The host watches; there's nothing to decide until it's done.
 */
export function AiReviewRunning({ steps }: Readonly<{ steps: AiStep[] }>) {
  const finished = steps.filter((step) => step.status === "done").length;
  const running = steps.find((step) => step.status === "running");
  const runningShare = running && running.total ? Math.min(running.done / running.total, 1) : 0;
  return (
    <section aria-label="AI review" className="grid gap-4 py-2">
      <p className="flex items-center gap-2 font-bold">
        <SparklesIcon aria-hidden className="text-indigo-700" />
        AI is reviewing every question
      </p>
      <Progress aria-label="AI review progress" value={finished + runningShare} max={steps.length} />
      <ol aria-label="What AI is doing" className="grid gap-2.5">
        {steps.map((step) => (
          <li key={step.key} className={cn("flex items-center gap-2.5 text-[0.95rem]", step.status === "waiting" ? "text-ink-600" : "text-ink-900")}>
            <span aria-hidden className="flex size-5 shrink-0 items-center justify-center">
              {step.status === "done" ? (
                <CheckIcon className="size-4.5 text-success" />
              ) : step.status === "running" ? (
                <LoaderCircleIcon className="size-4.5 animate-spin text-indigo-700" />
              ) : (
                <span className="size-2 rounded-pill bg-ink-200" />
              )}
            </span>
            <span className="flex-1">{step.label}</span>
            <span className="text-sm text-ink-600 tabular-nums">
              {step.status === "waiting" ? "" : step.total ? `${Math.min(step.done, step.total)} of ${step.total}` : "Nothing to do"}
              <span className="sr-only">{step.status === "done" ? ", done" : step.status === "running" ? ", in progress" : ", waiting"}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
