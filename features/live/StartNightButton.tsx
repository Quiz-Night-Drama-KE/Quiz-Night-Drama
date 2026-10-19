"use client";

import { PlayIcon } from "@/components/icons";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
import { startGame } from "./actions";
import { Notice } from "@/components/ui/notice";

export function StartNightButton({ nightId, blocker }: Readonly<{ nightId: string; blocker: string }>) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="accent"
        disabled={!!blocker || isPending}
        title={blocker || undefined}
        onClick={() =>
          startTransition(async () => {
            const result = await startGame(nightId);
            setError(result.error ?? "");
          })
        }
      >
        <PlayIcon aria-hidden />
        {isPending ? "Starting…" : "Start this night"}
      </Button>
      {blocker && <Notice tone="warning">{blocker}</Notice>}
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
