import { CheckIcon } from "@/components/icons";

type StepProps = { number: number; title: string; why: string; isDone: boolean; action: React.ReactNode };

export function SetupStep({ number, title, why, isDone, action }: Readonly<StepProps>) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
      <span
        aria-hidden
        className={
          isDone
            ? "grid size-9 shrink-0 place-items-center rounded-full bg-success-bg text-success"
            : "grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 font-display font-extrabold text-indigo-700"
        }
      >
        {isDone ? <CheckIcon className="size-5" /> : number}
      </span>
      <div className="grid min-w-48 flex-1 gap-0.5">
        <h3 className="font-display text-lg leading-tight font-extrabold">{title}</h3>
        <p className="text-ink-600">{why}</p>
      </div>
      {isDone ? (
        <span className="inline-flex min-h-11 items-center gap-1.5 font-bold text-success">
          <CheckIcon aria-hidden className="size-4.5" />
          Done
        </span>
      ) : (
        action
      )}
    </li>
  );
}
