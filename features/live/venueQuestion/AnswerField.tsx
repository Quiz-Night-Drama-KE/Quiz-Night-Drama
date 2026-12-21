import { cn } from "@/lib/utils";

type AnswerFieldProps = {
  /** What teams type, said inside the empty field. */
  placeholder: string;
  /** A number's unit, shown at the end of the field. */
  unit?: string | null;
  isNumber?: boolean;
};

/**
 * An empty answer box on the venue screen, with a blinking caret: teams see at a glance that this
 * question is typed out on their phones, not picked from choices. Decorative; the words say it.
 */
export function AnswerField({ placeholder, unit = null, isNumber = false }: Readonly<AnswerFieldProps>) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-[0.6em] rounded-lg border-2 border-(--color-screen-line) bg-(--color-screen-surface) px-[clamp(1rem,min(1.8vw,2.88vh),1.6rem)] py-[clamp(0.7rem,1.6vh,1.2rem)] text-[clamp(1.2rem,min(2.2vw,3.52vh),2rem)] font-bold",
        "shadow-[inset_0_3px_0_0_var(--color-screen-line)]",
        isNumber ? "max-w-[30rem]" : "max-w-[50rem]",
      )}
    >
      <span
        aria-hidden
        className="h-[1.2em] w-[3px] shrink-0 rounded-full bg-pink-500 motion-safe:animate-[caret-blink_1.1s_steps(1)_infinite]"
      />
      <span className="min-w-0 flex-1 truncate text-(--color-screen-muted)">{placeholder}</span>
      {unit && <span className="shrink-0 font-display font-extrabold text-(--color-screen-fg)">{unit}</span>}
    </div>
  );
}
