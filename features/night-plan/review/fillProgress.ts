"use client";

import { useSyncExternalStore } from "react";
import type { ChecklistStep } from "@/components/ui/feedback/step-checklist";
import { fillRoundWithAi, prepareRoundFill } from "@/features/ai/actions";
import { plural } from "@/lib/format/plural";

/** An AI fill under way: what the review window shows until the new questions are ready to review. */
export type FillProgress = { id: number; heading: string; steps: ChecklistStep[]; writingSince: number | null };

let current: FillProgress | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function publish(next: FillProgress | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function useFillProgress(): FillProgress | null {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => current,
    () => null,
  );
}

const step = (key: string, label: string, status: ChecklistStep["status"], detail?: string): ChecklistStep => ({ key, label, done: 0, total: 0, status, detail: detail ?? "" });

/**
 * Fills one round with AI, publishing each real step as it happens: looking at the round, what it
 * steers clear of, then writing (with the seconds so far). `part` says where it is in a whole-night fill;
 * `notes`, when given, is what the host just told AI about the round.
 */
export async function fillRoundWithProgress(nightId: string, roundId: string, part = "", notes?: string): Promise<{ error?: string; added?: number }> {
  const id = nextId++;
  const heading = (topic: string) => `AI is writing questions${topic ? ` for ${topic}` : ""}${part ? ` (${part})` : ""}`;
  publish({ id, heading: heading(""), writingSince: null, steps: [step("look", "Looking at the round", "running"), step("avoid", "Steering clear of questions already asked", "waiting"), step("write", "Writing and checking questions", "waiting")] });

  const plan = await prepareRoundFill(nightId, roundId);
  if (plan.error || !plan.needed) {
    publish(null);
    return { error: plan.error ?? "This round already has all its questions." };
  }
  const needed = plural(plan.needed, "question");
  publish({
    id,
    heading: heading(plan.topic ?? ""),
    writingSince: Date.now(),
    steps: [
      step("look", `Looking at the round: ${needed} to write`, "done"),
      step("avoid", "Steering clear of questions already asked", "done", `${plan.avoiding ?? 0}`),
      step("write", `Writing and checking ${needed}`, "running"),
    ],
  });

  const result = await fillRoundWithAi(nightId, roundId, notes);
  publish(null);
  return result;
}
