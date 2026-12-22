import { CheckIcon, LoaderCircleIcon, SparklesIcon } from "@/components/icons"
import { Progress } from "@/components/ui/feedback/progress"
import { cn } from "@/lib/utils"

/** One step of a long job. `detail` replaces the "3 of 10" count, e.g. "12 s" while AI writes. */
export type ChecklistStep = { key: string; label: string; done: number; total: number; status: "waiting" | "running" | "done"; detail?: string }

function stepCount(step: ChecklistStep): string {
  if (step.detail !== undefined) return step.detail
  if (step.status === "waiting") return ""
  return step.total ? `${Math.min(step.done, step.total)} of ${step.total}` : "Nothing to do"
}

/**
 * A long AI job as a checklist: what it's doing, each step with its count, and one bar for the whole job.
 * The person watches; there's nothing to decide until it's done.
 */
export function StepChecklist({ title, steps }: Readonly<{ title: string; steps: ChecklistStep[] }>) {
  const finished = steps.filter((step) => step.status === "done").length
  const running = steps.find((step) => step.status === "running")
  const runningShare = running && running.total ? Math.min(running.done / running.total, 1) : 0
  return (
    <section aria-label={title} className="grid gap-4 py-2">
      <p className="flex items-center gap-2 font-bold">
        <SparklesIcon aria-hidden className="text-indigo-700" />
        {title}
      </p>
      <Progress aria-label={`${title}: progress`} value={finished + runningShare} max={steps.length} />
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
              {stepCount(step)}
              <span className="sr-only">{step.status === "done" ? ", done" : step.status === "running" ? ", in progress" : ", waiting"}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
