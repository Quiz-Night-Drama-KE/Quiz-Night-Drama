import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

type StepProps = { title: string; isDone: boolean; action: React.ReactNode };

/** One row of the setup checklist: ticked and struck through when done, otherwise its action button. */
export function SetupStep({ title, isDone, action }: Readonly<StepProps>) {
  return (
    <li className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
      <span
        aria-hidden
        className={cn("grid size-6 shrink-0 place-items-center rounded-full", isDone ? "bg-indigo-700 text-white" : "border-2 border-ink-400")}
      >
        {isDone && <CheckIcon className="size-3.5" />}
      </span>
      <h3 className={cn("min-w-0 flex-1 text-sm font-bold", isDone && "text-ink-600 line-through decoration-ink-400")}>
        {title}
        {isDone && <span className="sr-only"> (done)</span>}
      </h3>
      {!isDone && action}
    </li>
  );
}
