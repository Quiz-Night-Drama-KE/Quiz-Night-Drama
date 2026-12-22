"use client";

import { useState } from "react";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";

type Props = { code: string; compact?: boolean };

/**
 * The code a team types on a new phone to rejoin, with Copy. It stays folded under "Switching phones?",
 * so a team that just joined isn't handed a second code with no reason to use it. Compact sits in the in-game header.
 */
export function TeamCode({ code, compact = false }: Readonly<Props>) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  const copy = async () => {
    try {
      await copyText(code);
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
      <Collapsible className="grid justify-items-end gap-1">
        <SwitchingPhonesTrigger />
        <CollapsibleContent className="grid justify-items-end gap-1">
          <p className="flex items-center gap-1.5 text-sm text-ink-600">
            Team code
            <code className="font-mono font-bold tracking-[0.12em] text-ink-900 select-all">{code}</code>
            <Button type="button" variant="ghost" size="icon" className="-my-2 size-11" aria-label="Copy team code" onClick={() => void copy()}>
              {copyState === "copied" ? <CheckIcon aria-hidden className="text-success" /> : <CopyIcon aria-hidden />}
            </Button>
          </p>
          <p className="text-sm text-ink-600">On the new phone, enter the game PIN, then this code.</p>
          {feedback}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <Collapsible className="grid w-full gap-2">
      <SwitchingPhonesTrigger />
      <CollapsibleContent className="grid gap-2">
        <p className="text-sm text-ink-600">On the new phone, enter the game PIN, then this team code.</p>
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
        {feedback}
      </CollapsibleContent>
    </Collapsible>
  );
}

function SwitchingPhonesTrigger() {
  return (
    <CollapsibleTrigger className="group flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-md text-sm font-bold text-ink-600 outline-none hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
      Switching phones?
      <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-panel-open:rotate-180" />
    </CollapsibleTrigger>
  );
}

/**
 * Copies with the Clipboard API where the page allows it. Browsers only offer it on https,
 * so a phone testing over the local network (http) falls back to the older copy command.
 */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Denied or blocked: try the older way below.
    }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  field.setSelectionRange(0, text.length);
  const copied = typeof document.execCommand === "function" && document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Copy was refused.");
}
