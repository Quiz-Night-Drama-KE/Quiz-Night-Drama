"use client";

import { useState } from "react";
import { CheckIcon, LoaderCircleIcon } from "@/components/icons";
import { Toggle } from "@/components/ui/inputs/toggle";
import type { Checkin } from "@/lib/live/checkins";
import { cn } from "@/lib/utils";
import { submitCheckin } from "../actions";
import { OptionTile } from "../answers/OptionTile";
import { optionLabel, optionTone } from "../answers/answerTypes";
import { buzz, phasePill, stageCard } from "../playStyles";

type Props = { checkin: Checkin; choice: number | null; refresh: () => Promise<void> };

/**
 * Between rounds: "How's it going?" with 4 answers. Just for fun, not scored; the venue screen shows the tally.
 * The first tap locks in, like any other answer: the pick pops and fills, the rest step back.
 */
export function CheckinCard({ checkin, choice, refresh }: Readonly<Props>) {
  const [picked, setPicked] = useState<number | null>(choice);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const isLocked = picked !== null;
  const isDone = isLocked && !isSaving && !error;
  const pick = async (index: number) => {
    if (isLocked) return;
    setPicked(index);
    setIsSaving(true);
    buzz(30);
    const result = await submitCheckin(index);
    setIsSaving(false);
    setError(result.error ?? "");
    // A pick that didn't send can be tried again; one the team already made stays.
    if (result.error && result.error !== "Your team has already answered.") setPicked(null);
    await refresh();
  };
  return (
    <section
      aria-label="Check-in"
      className={cn(stageCard, "grid gap-3 px-4 py-4 transition-colors duration-(--duration-slow)", isDone && "bg-pink-50")}
    >
      <p className="text-sm text-ink-900">While the host marks the round:</p>
      <h2 className="font-display text-xl font-extrabold text-ink-900">{checkin.question}</h2>
      <div className="grid gap-2">
        {checkin.answers.map((answer, index) => {
          const isPicked = picked === index;
          return (
            <Toggle
              key={answer}
              variant="option"
              size="lg"
              pressed={isPicked}
              aria-label={optionLabel(index, answer)}
              aria-busy={isPicked && isSaving}
              disabled={isLocked}
              onPressedChange={() => void pick(index)}
              className={cn(
                "gap-3 ps-2 transition-[opacity,transform] disabled:opacity-100",
                optionTone(index).row,
                isPicked && "motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:duration-300 motion-safe:ease-(--ease-pop)",
                isLocked && !isPicked && "[&:disabled]:opacity-45 motion-safe:scale-[0.97]",
              )}
            >
              <OptionTile index={index} />
              <span className="min-w-0 flex-1 wrap-break-word">{answer}</span>
              {isPicked && (isSaving ? <LoaderCircleIcon aria-hidden className="size-6 motion-safe:animate-spin" /> : <CheckIcon aria-hidden className="size-6" />)}
            </Toggle>
          );
        })}
      </div>
      <p aria-live="polite" className="sr-only">
        {isDone ? `Locked in: ${checkin.answers[picked]}` : ""}
      </p>
      {isDone && (
        <div className="grid justify-items-center gap-1.5 text-center">
          <p className={cn(phasePill, "flex items-center gap-2 text-lg motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500 motion-safe:ease-(--ease-pop)")}>
            <CheckIcon aria-hidden className="size-5" /> Locked in!
          </p>
          <p className="text-sm text-ink-900">Watch the venue screen for everyone’s answers.</p>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
