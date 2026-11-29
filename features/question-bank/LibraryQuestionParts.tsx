"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RestoreIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { applyTimelessRewrite } from "@/features/night-plan/questionActions";
import { FormMessage } from "@/features/auth/FormMessage";
import { formatShortDate } from "@/lib/nights/title";
import { keepLibraryQuestion, restoreLibraryQuestion } from "./libraryActions";
import type { LibraryItem } from "./types";

/** "Played 4 times, 62% correct" or "Not played yet". */
export function playedLine(item: Pick<LibraryItem, "timesPlayed" | "percentCorrect">): string {
  if (!item.timesPlayed) return "Not played yet";
  const percent = item.percentCorrect === null ? "" : `, ${item.percentCorrect}% correct`;
  return `${item.timesPlayed} answer${item.timesPlayed === 1 ? "" : "s"}${percent}`;
}

/** "Wed 21 Oct 2026, The Arc", or "Never" when there's no date. */
export function lastUsedLine(item: Pick<LibraryItem, "lastUsedOn" | "lastUsedVenue">): string {
  if (!item.lastUsedOn) return "Not recorded";
  return [formatShortDate(item.lastUsedOn.slice(0, 10)), item.lastUsedVenue ?? ""].filter(Boolean).join(", ");
}

type Props = { item: LibraryItem; onEdit: () => void };

export function Fact({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-xs font-bold text-ink-600">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/** What the host can do about a possibly out-of-date question: keep it, use AI's rewording, or edit it. */
export function ResolveFlag({ item, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) return setProblem(result.error);
      setProblem("");
      router.refresh();
    });
  return (
    <Notice tone="warning">
      <p className="text-sm text-ink-900">
        <b>Why it may be out of date:</b> {item.outOfDate}
      </p>
      {item.rewrite && (
        <p className="text-sm text-ink-900">
          <b>Suggested rewording:</b> {item.rewrite.question}
          {item.rewrite.answer && <> (answer: {item.rewrite.answer})</>}
        </p>
      )}
      <FormMessage>{problem}</FormMessage>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => keepLibraryQuestion(item.id))} aria-label={`Keep “${item.text}” as it is`}>
          Keep as it is
        </Button>
        {item.rewrite && (
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => applyTimelessRewrite(item.nightId, item.id))} aria-label={`Use the suggested rewording for “${item.text}”`}>
            Use suggested rewording
          </Button>
        )}
        <Button size="sm" variant="outline" disabled={isPending} onClick={onEdit} aria-label={`Edit “${item.text}” to fix it`}>
          Edit to fix
        </Button>
      </div>
    </Notice>
  );
}

/** Restores an archived question so it is offered for new nights again. */
export function RestoreButton({ item }: Readonly<{ item: LibraryItem }>) {
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        aria-label={`Restore “${item.text}”`}
        onClick={() =>
          startTransition(async () => {
            const result = await restoreLibraryQuestion(item.id);
            if (result.error) return setProblem(result.error);
            router.refresh();
          })
        }
      >
        <RestoreIcon aria-hidden />
        Restore
      </Button>
      <FormMessage>{problem}</FormMessage>
    </>
  );
}
