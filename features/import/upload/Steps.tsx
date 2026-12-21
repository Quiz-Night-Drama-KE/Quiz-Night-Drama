import { CheckIcon } from "@/components/icons";
import { DialogTitle } from "@/components/ui/dialogs/dialog";
import { cn } from "@/lib/utils";

const STEP_LABELS = ["Upload", "Details", "Review"];

/** Where the host is in the import: upload, quiz details, then review, where approving imports. */
export function Steps({ step }: Readonly<{ step: 1 | 2 | 3 }>) {
  return (
    <ol aria-label="Import progress" className="flex flex-wrap items-center gap-2 text-[0.85rem] font-bold text-ink-600">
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

export function StageHeading({ title, step }: Readonly<{ title: string; step: 2 | 3 }>) {
  return (
    <div className="grid gap-2.5">
      <DialogTitle>{title}</DialogTitle>
      <Steps step={step} />
    </div>
  );
}

