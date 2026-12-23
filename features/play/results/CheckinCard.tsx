"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/inputs/toggle";
import { checkinFor } from "@/lib/live/checkins";
import { submitCheckin } from "../actions";

type Props = { gameId: string; roundNumber: number; choice: number | null; refresh: () => Promise<void> };

/**
 * Between rounds: "How's it going?" with 4 answers. Just for fun, not scored; the venue screen shows the tally.
 * The first tap locks in, like any other answer.
 */
export function CheckinCard({ gameId, roundNumber, choice, refresh }: Readonly<Props>) {
  const checkin = checkinFor(gameId, roundNumber);
  const [picked, setPicked] = useState<number | null>(choice);
  const [error, setError] = useState("");
  const isLocked = picked !== null;
  const pick = async (index: number) => {
    if (isLocked) return;
    setPicked(index);
    const result = await submitCheckin(index);
    setError(result.error ?? "");
    // A pick that didn't send can be tried again; one the team already made stays.
    if (result.error && result.error !== "Your team has already answered.") setPicked(null);
    await refresh();
  };
  return (
    <section aria-label="Check-in" className="grid gap-2.5 rounded-md border border-ink-200 bg-white px-3.5 py-3">
      <p className="text-sm text-ink-600">While the host marks the round:</p>
      <h2 className="font-display text-lg font-extrabold">{checkin.question}</h2>
      <div className="grid gap-2">
        {checkin.answers.map((answer, index) => (
          <Toggle
            key={answer}
            variant="option"
            pressed={picked === index}
            disabled={isLocked}
            onPressedChange={() => void pick(index)}
            className="data-pressed:bg-type-info-bg data-pressed:text-type-info-fg disabled:opacity-100 data-pressed:disabled:opacity-100 [&:disabled:not([data-pressed])]:opacity-50"
          >
            <span className="min-w-0 break-words">{answer}</span>
          </Toggle>
        ))}
      </div>
      {isLocked && !error && (
        <p role="status" className="text-sm text-ink-600">
          Locked in. Watch the venue screen for everyone’s answers.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </section>
  );
}
