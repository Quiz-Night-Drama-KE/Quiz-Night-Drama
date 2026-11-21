"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { FRESHNESS_BATCH } from "@/lib/ai/freshness";
import { checkOutOfDateQuestions } from "./tagActions";

function checkedMessage(checked: number, flagged: number): string {
  const what = `Checked ${checked} question${checked === 1 ? "" : "s"}`;
  if (!flagged) return `${what}. None look out of date.`;
  return `${what}. ${flagged} may be out of date and will wait for your review when used.`;
}

/** Past questions AI hasn't checked for staleness ("Who is the current…?"); AI checks them 150 at a time. */
export function FreshnessCheckNotice({
  unchecked,
  onChecked,
}: Readonly<{ unchecked: number; onChecked: () => void }>) {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  if (!unchecked && !message) return null;
  const check = () =>
    startTransition(async () => {
      const result = await checkOutOfDateQuestions();
      setMessage(
        result.error ??
          checkedMessage(result.checked ?? 0, result.flagged ?? 0),
      );
      onChecked();
    });
  return (
    <Notice
      tone="info"
      title={
        unchecked
          ? `${unchecked} past question${unchecked === 1 ? " hasn’t" : "s haven’t"} been checked for out-of-date answers`
          : "All past questions checked"
      }
      action={
        unchecked > 0 && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={check}
          >
            {isPending ? "Checking…" : "Check for out-of-date questions"}
          </Button>
        )
      }
    >
      Answers like “the current Miss Universe” change. Each click checks{" "}
      {FRESHNESS_BATCH} (1 AI unit); AI only flags them, it never changes a
      question.
      {message && (
        <p role="status" className="mt-1 font-bold">
          {message}
        </p>
      )}
    </Notice>
  );
}
