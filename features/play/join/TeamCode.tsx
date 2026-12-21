"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

type Props = { code: string; compact?: boolean };

/** The code a team types on a new phone to rejoin, with Copy. Compact sits in the in-game header. */
export function TeamCode({ code, compact = false }: Readonly<Props>) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable.");
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };

  const feedback = (
    <>
      {copyState === "error" && (
        <p role="alert" className="text-sm text-danger">
          Couldn’t copy. Select the code to copy it manually.
        </p>
      )}
      <p role="status" className="sr-only">
        {copyState === "copied" ? "Team code copied." : ""}
      </p>
    </>
  );

  if (compact) {
    return (
      <div className="grid justify-items-end gap-1">
        <p className="flex items-center gap-1.5 text-sm text-ink-600">
          Team code
          <code className="font-mono font-bold tracking-[0.12em] text-ink-900">{code}</code>
          <Button type="button" variant="ghost" size="icon" className="-my-2 size-11" aria-label="Copy team code" onClick={() => void copy()}>
            {copyState === "copied" ? <CheckIcon aria-hidden className="text-success" /> : <CopyIcon aria-hidden />}
          </Button>
        </p>
        {feedback}
      </div>
    );
  }

  return (
    <div className="grid w-full gap-2">
      <p className="text-sm font-bold text-ink-700">Team code</p>
      <div className="flex items-center justify-between gap-3">
        <code className="flex gap-1">
          {/* Spelled out so a screen reader reads letters, not a made-up word. */}
          <span className="sr-only">{code.split("").join(" ")}</span>
          {code.split("").map((letter, index) => (
            <span
              // A code can repeat letters, so the position is the key.
              key={index}
              aria-hidden
              className="grid h-11 w-9 place-items-center rounded-md border-2 border-ink-900 bg-white font-display text-xl font-extrabold text-ink-900"
            >
              {letter}
            </span>
          ))}
        </code>
        <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
          {copyState === "copied" ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copyState === "copied" ? "Copied" : "Copy"}
        </Button>
      </div>
      <p className="text-sm text-ink-600">Switching phones? Enter the game PIN, then this code.</p>
      {feedback}
    </div>
  );
}
