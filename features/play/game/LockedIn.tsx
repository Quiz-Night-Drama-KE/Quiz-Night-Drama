import { CheckIcon, LockIcon } from "@/components/icons";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { LETTERS, optionTone } from "../answers/answerTypes";
import { display } from "../playStyles";

type Props = { question: CurrentQuestion; answer: string | string[] };

/** The answer as chips, each choice with its coloured option letter. */
function AnswerChips({ question, answer }: Readonly<Props>) {
  const parts = (Array.isArray(answer) ? answer : [answer]).filter((part) => part.trim() !== "");
  const options = question.type === "button" || question.type === "checkbox" ? (question.options ?? []) : [];
  return (
    <ul aria-label="Your answer" className="flex flex-wrap justify-center gap-2.5">
      {parts.map((part) => {
        const index = options.indexOf(part);
        // A round letter badge sits evenly inside the round chip, with the same gap on every side.
        return (
          <li key={part} className="flex min-h-14 min-w-0 items-center gap-3 rounded-pill border-2 border-ink-900 bg-white py-1.5 ps-1.5 pe-5 text-lg font-bold text-ink-900">
            {index >= 0 ? (
              <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full font-display text-lg leading-none font-extrabold", optionTone(index).tile)}>
                {LETTERS[index]}
              </span>
            ) : (
              <span aria-hidden className="ms-3" />
            )}
            <span className="min-w-0 wrap-break-word">
              {index >= 0 && <span className="sr-only">{LETTERS[index]}. </span>}
              {part}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** After the team locks in: one clear confirmation, the answer, and a calm wait for the host. */
export function LockedIn({ question, answer }: Readonly<Props>) {
  return (
    <div className="grid justify-items-center gap-3 py-2 text-center">
      <span aria-hidden className="grid size-16 place-items-center rounded-full border-(length:--outline-width) border-ink-900 bg-mint-400 text-ink-900 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300 motion-safe:ease-pop">
        <CheckIcon className="size-9" />
      </span>
      <p role="status" className={cn(display, "text-3xl text-ink-900")}>
        Locked in!
      </p>
      <AnswerChips question={question} answer={answer} />
      <p className="flex items-center gap-2 font-bold text-ink-900">
        <span aria-hidden className="size-2.5 rounded-full bg-magenta-700 motion-safe:animate-pulse" />
        Waiting for the host…
      </p>
    </div>
  );
}

/** Time ran out (or the question closed) with or without an answer. */
export function TimeUp({ question, answer }: Readonly<{ question: CurrentQuestion; answer: string | string[] | null }>) {
  const hasAnswer = answer !== null && (Array.isArray(answer) ? answer.some((part) => part.trim() !== "") : answer.trim() !== "");
  return (
    <div className="grid justify-items-center gap-3 py-2 text-center">
      <p className="flex items-center gap-2 font-display text-xl font-extrabold text-ink-900">
        <LockIcon aria-hidden className="size-5" /> {hasAnswer ? "Time’s up. Your answer:" : "Time’s up. No answer this time."}
      </p>
      {hasAnswer && <AnswerChips question={question} answer={answer} />}
    </div>
  );
}
