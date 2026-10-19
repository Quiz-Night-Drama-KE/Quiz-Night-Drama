"use client";

import { PlayIcon } from "@/components/icons";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
import { startGame } from "./actions";

/** Starts a ready night (the Go live list only shows nights with full, reviewed rounds). */
export function StartNightButton({ nightId }: Readonly<{ nightId: string }>) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="accent"
        disabled={isPending}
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
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
