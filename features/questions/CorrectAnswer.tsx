import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { AnswerText } from "./OrderedAnswer";

/** A question's correct answer with a green tick: the same look in the library, a night's rounds and the live game. */
export function CorrectAnswer({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <span className={cn("inline-flex min-w-0 items-start gap-1 font-medium text-ink-900", className)}>
      <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
      <span className="sr-only">Answer: </span>
      <span className="min-w-0">{typeof children === "string" ? <AnswerText text={children} /> : children}</span>
    </span>
  );
}
