"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/feedback/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { OptionTile } from "@/features/play/answers/OptionTile";
import { type CheckinTone, isCheckinTone, nightCheckins } from "@/lib/live/checkins";
import type { PlannedRound } from "../queries";
import { setCheckinTone } from "./checkinActions";
import { EditCheckinDialog } from "./EditCheckinDialog";

const TONES: { value: CheckinTone; label: string }[] = [
  { value: "playful", label: "Playful" },
  { value: "workplace", label: "Workplace" },
  { value: "none", label: "Off" },
];

type CheckinsSectionProps = { nightId: string; tone: CheckinTone; rounds: PlannedRound[] };

/**
 * The quick "How's it going?" check-in after each round, as teams will see it: a tone for the
 * built-in set (or none), and any round's check-in rewritten for tonight's crowd.
 */
export function CheckinsSection({ nightId, tone, rounds }: Readonly<CheckinsSectionProps>) {
  const router = useRouter();
  const [shownTone, setShownTone] = useState(tone);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const planned = nightCheckins(nightId, shownTone, rounds.map((round) => round.checkin));

  const chooseTone = (next: CheckinTone) => {
    setShownTone(next);
    startTransition(async () => {
      const result = await setCheckinTone(nightId, next);
      setError(result.error ?? "");
      if (result.error) setShownTone(tone);
      else router.refresh();
    });
  };

  return (
    <section aria-labelledby="checkins-heading" className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="checkins-heading" className="sr-only">
            Check-ins
          </h2>
          <p className="text-sm text-ink-600">While you mark each round, teams answer a quick question on their phones. Just for fun, not scored.</p>
        </div>
        <ToggleGroup
          aria-label="Check-in tone"
          value={[shownTone]}
          disabled={isPending}
          onValueChange={(values: string[]) => {
            const next = values.at(-1);
            if (isCheckinTone(next) && next !== shownTone) chooseTone(next);
          }}
          className="gap-1"
        >
          {TONES.map((option) => (
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              size="sm"
              className="min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700"
            >
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <FormMessage>{error}</FormMessage>
      {shownTone === "none" ? (
        <p className="rounded-md border border-dashed border-ink-200 px-4 py-3 text-ink-700">
          No check-ins tonight. After each round, the venue screen goes straight to the results.
        </p>
      ) : (
        <ol aria-label="Check-ins after each round" className="grid gap-2">
          {rounds.map((round, index) => {
            const checkin = planned[index];
            if (!checkin) return null;
            return (
              <li key={round.id} className="grid gap-2 rounded-md border border-ink-200 bg-white px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-2 text-sm text-ink-600">
                    After round {round.number}: {round.topic}
                    {round.checkin && <Chip variant="info">Your own</Chip>}
                  </p>
                  <Button variant="ghost" size="sm" aria-label={`Edit the check-in after round ${round.number}`} onClick={() => setEditingId(round.id)}>
                    Edit
                  </Button>
                </div>
                <p className="font-bold text-ink-900">{checkin.question}</p>
                {/* The phone's coloured A–D tiles, smaller: a preview of what teams will see. */}
                <ol aria-label="Answers" className="grid gap-x-6 gap-y-2 text-[0.95rem] text-ink-900 min-[641px]:grid-cols-2">
                  {checkin.answers.map((answer, index) => (
                    <li key={`${index}-${answer}`} className="flex items-center gap-2.5">
                      <OptionTile index={index} size="sm" />
                      <span className="sr-only">{String.fromCharCode(65 + index)}. </span>
                      <span className="min-w-0">{answer}</span>
                    </li>
                  ))}
                </ol>
                {editingId === round.id && (
                  <EditCheckinDialog
                    nightId={nightId}
                    roundId={round.id}
                    roundNumber={round.number}
                    checkin={checkin}
                    isCustom={!!round.checkin}
                    open
                    onClose={() => setEditingId(null)}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
