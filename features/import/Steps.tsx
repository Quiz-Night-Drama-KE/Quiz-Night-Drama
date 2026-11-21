import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const STEP_LABELS = ["Upload", "Approve questions"];

/** Where the host is in the two-step import. */
export function Steps({ step }: Readonly<{ step: 1 | 2 }>) {
  return (
    <ol aria-label="Import progress" className="flex items-center gap-2 text-[0.85rem] font-bold text-ink-600">
      {STEP_LABELS.map((label, index) => {
        const number = index + 1;
        const isCurrent = number === step;
        const isDone = number < step;
        return (
          <li key={label} aria-current={isCurrent ? "step" : undefined} className={cn("flex items-center gap-1.5", isCurrent && "text-indigo-700")}>
            {index > 0 && <span aria-hidden className="h-0.5 w-6 rounded-pill bg-ink-200" />}
            <span
              aria-hidden
              className={cn(
                "grid size-6 place-items-center rounded-full bg-ink-100 text-xs",
                isCurrent && "bg-indigo-700 text-white",
                isDone && "bg-success-bg text-success",
              )}
            >
              {isDone ? <CheckIcon className="size-3.5" /> : number}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
