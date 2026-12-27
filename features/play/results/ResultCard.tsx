"use client";

import { useEffect, useState } from "react";
import { CheckIcon, FlagIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/fields/form-fields";
import type { PlayerResult } from "@/lib/live/playerView";
import { AnswerText } from "@/features/questions/OrderedAnswer";
import { cn } from "@/lib/utils";
import { flagMark } from "../actions";
import { buzz, display, stageCard } from "../playStyles";

/** A mark the team thinks is wrong goes to the host to settle. */
function FlagMark({ questionId }: Readonly<{ questionId: string }>) {
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | string>(
    "idle",
  );
  if (status === "sent")
    return (
      <p className="text-sm text-ink-900">Flag sent. The host will check it.</p>
    );
  if (!isOpen) {
    return (
      // The whole strip is the button: a tap anywhere along it opens the note, not just on the words.
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start"
        onClick={() => setIsOpen(true)}
      >
        <FlagIcon aria-hidden /> Flag this mark
      </Button>
    );
  }
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setStatus("sending");
        const result = await flagMark(questionId, note);
        setStatus(result.error ?? "sent");
      }}
    >
      <TextareaField
        id={`flag-${questionId}`}
        label="What&rsquo;s wrong with the mark?"
        maxLength={300}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      {status !== "idle" && status !== "sending" && (
        <p role="alert" className="text-sm text-danger">
          {status}
        </p>
      )}
      <Button
        type="submit"
        size="sm"
        className="justify-self-start"
        disabled={status === "sending"}
      >
        Send flag
      </Button>
    </form>
  );
}

const TONES = {
  right: { card: "bg-mint-100", badge: "bg-white text-mint-700" },
  partial: { card: "bg-butter-100", badge: "bg-white text-butter-700" },
  wrong: { card: "bg-red-50", badge: "bg-red-700 text-white" },
  none: { card: "bg-ink-100", badge: "bg-white text-ink-700" },
} as const;

/**
 * Once the host shows a question's answer: right or wrong, flooded in its colour, with the team's answer
 * beside the correct one. Only this question's points show; standings wait for the end of the round.
 */
export function ResultCard({
  result,
  myAnswer,
}: Readonly<{ result: PlayerResult; myAnswer?: string | null }>) {
  const isRight = result.points >= result.maxPoints && result.points > 0;
  const isPartial = result.points > 0 && !isRight;
  const tone = !result.answered
    ? "none"
    : isRight
      ? "right"
      : isPartial
        ? "partial"
        : "wrong";
  const heading = {
    none: "No answer this time",
    right: "Right!",
    partial: "Partly right",
    wrong: "Not this time",
  }[tone];
  useEffect(() => {
    if (tone === "right") buzz([40, 60, 40]);
  }, [tone]);
  return (
    <section
      aria-label="Your result"
      className={cn(
        stageCard,
        TONES[tone].card,
        "grid justify-items-center gap-3 px-4 py-5 text-center text-ink-900 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in-0",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-20 place-items-center rounded-full border-(length:--outline-width) border-ink-900 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:spin-in-12 motion-safe:delay-150 motion-safe:duration-500 motion-safe:ease-pop motion-safe:fill-mode-both",
          TONES[tone].badge,
        )}
      >
        {result.points > 0 ? (
          <CheckIcon className="size-11" />
        ) : (
          <XIcon className="size-11" />
        )}
      </span>
      <h2 className={cn(display, "text-4xl")}>{heading}</h2>
      {result.points > 0 && (
        <p className="rounded-pill border-2 border-ink-900 bg-white px-4 py-1 font-display text-xl font-extrabold tabular-nums">
          +{result.points}
          <span className="sr-only">
            {" "}
            point{result.points === 1 ? "" : "s"}
          </span>
        </p>
      )}
      <dl className="grid w-full gap-2 rounded-md bg-white px-3 py-3 text-left min-[380px]:grid-cols-2">
        {myAnswer && (
          <div className="min-w-0">
            <dt className="text-sm text-ink-700">Your answer</dt>
            <dd className="font-bold wrap-break-word">
              <AnswerText text={myAnswer} />
            </dd>
          </div>
        )}
        <div className="min-w-0">
          <dt className="text-sm text-ink-700">Correct answer</dt>
          <dd className="font-bold wrap-break-word">
            <AnswerText text={result.answer} />
          </dd>
        </div>
      </dl>
      {/* Full marks can't be marked any better, so there is nothing to flag. */}
      {result.answered && !isRight && (
        <div className="w-full rounded-md bg-white/80 text-left has-[form]:px-2 has-[form]:py-1">
          <FlagMark questionId={result.questionId} />
        </div>
      )}
    </section>
  );
}
