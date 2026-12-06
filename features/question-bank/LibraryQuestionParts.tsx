"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { applyTimelessRewrite } from "@/features/night-plan/questionActions";
import { FormMessage } from "@/features/auth/FormMessage";
import { keepLibraryQuestion } from "./libraryActions";
import type { LibraryItem } from "./types";

type Props = { item: LibraryItem; onEdit: () => void };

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
