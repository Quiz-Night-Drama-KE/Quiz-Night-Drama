"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { tagQuestionTopics } from "./tagActions";

/** Past questions without a topic can't be found by topic; AI sorts them, 150 at a time. */
export function TopicTagNotice({
  untagged,
  onTagged,
  hint = "They won’t show here until sorted.",
}: Readonly<{ untagged: number; onTagged: () => void; /** What not having a topic costs, in the place this is shown. */ hint?: string }>) {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  if (!untagged) return null;
  const sort = () =>
    startTransition(async () => {
      const result = await tagQuestionTopics();
      setMessage(result.error ?? `Sorted ${result.tagged} question${result.tagged === 1 ? "" : "s"} into topics.`);
      onTagged();
    });
  return (
    <Notice
      tone="info"
      title={`${untagged} past question${untagged === 1 ? " has" : "s have"} no topic yet`}
      action={
        <Button size="sm" variant="outline" disabled={isPending} onClick={sort}>
          {isPending ? "Sorting…" : "Sort with AI"}
        </Button>
      }
    >
      {hint} Each click sorts 150 (1 AI unit).
      {message && (
        <p role="status" className="mt-1 font-bold">
          {message}
        </p>
      )}
    </Notice>
  );
}
