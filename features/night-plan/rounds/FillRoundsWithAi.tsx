"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { requestReview } from "../review/reviewRequest";
import { fillRoundWithProgress } from "../review/fillProgress";
import type { AllowanceNote } from "@/lib/ai/allowance";
import type { PlannedRound } from "../queries";

/** Rounds that still have room for questions. */
export function roundsWithRoom(rounds: PlannedRound[]): PlannedRound[] {
  return rounds.filter((round) => round.questions.length < round.plannedCount);
}

/**
 * One button for a whole night: AI writes the missing questions for every round with room, one round
 * at a time, then the review window opens on everything waiting. Shown only while two or more rounds have room.
 */
export function FillRoundsWithAi({ nightId, rounds, aiNote = null }: Readonly<{ nightId: string; rounds: PlannedRound[]; aiNote?: AllowanceNote | null }>) {
  const router = useRouter();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const open = roundsWithRoom(rounds);
  // Used up: the round menus say so; a button that can't work would only confuse.
  if ((open.length < 2 || aiNote?.isUsedUp) && !progress) return null;

  const fill = async () => {
    setError("");
    const failed: string[] = [];
    for (const [index, round] of open.entries()) {
      setProgress({ done: index, total: open.length });
      const result = await fillRoundWithProgress(nightId, round.id, `round ${index + 1} of ${open.length}`);
      if (result.error) failed.push(`${round.topic}: ${result.error}`);
    }
    setProgress(null);
    router.refresh();
    if (failed.length < open.length) requestReview(null);
    if (failed.length) setError(failed.join(" "));
  };

  return (
    <div className="grid justify-items-end gap-1">
      <Button size="sm" variant="outline" onClick={fill} disabled={!!progress} aria-busy={!!progress}>
        {progress ? <LoaderCircleIcon aria-hidden className="animate-spin" /> : <SparklesIcon aria-hidden />}
        {progress ? `Writing round ${progress.done + 1} of ${progress.total}…` : "Fill empty rounds with AI"}
      </Button>
      {aiNote && !error && <p className="max-w-64 text-right text-xs text-warning">{aiNote.text}</p>}
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
