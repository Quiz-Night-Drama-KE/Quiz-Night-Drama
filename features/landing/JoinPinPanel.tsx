"use client";

import { type FormEvent, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { formatPin } from "@/lib/format/pin";

const PIN_LENGTH = 6;

const subscribeToNothing = () => () => {};

/**
 * The landing page's join box: type the PIN from the venue screen and go to /join with it filled in,
 * where the team picks a name and an avatar. A plain GET form, so it works before JavaScript loads.
 * Join gives a little wiggle once the PIN is complete.
 */
export function JoinPinPanel() {
  const [pin, setPin] = useState("");
  const isComplete = pin.length === PIN_LENGTH;
  const [showError, setShowError] = useState(false);
  const hasError = showError && !isComplete;
  const inputRef = useRef<HTMLInputElement>(null);

  /** Digits go on the end: the field reformats as you type, so a caret mid-PIN would scramble the order. */
  const caretToEnd = () => {
    const input = inputRef.current;
    if (input) {
      requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
    }
  };
  // Once hydrated, the inline message replaces the browser's own bubble; without JavaScript, required/pattern still guard.
  const isHydrated = useSyncExternalStore(subscribeToNothing, () => true, () => false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!isComplete) {
      event.preventDefault();
      setShowError(true);
      inputRef.current?.focus();
      caretToEnd();
    }
  };

  return (
    <form
      action="/join"
      method="get"
      noValidate={isHydrated}
      onSubmit={onSubmit}
      className="grid w-full max-w-[40rem] grid-cols-[minmax(0,1fr)] gap-5"
    >
      <h1 id="join-title" className="font-display text-[clamp(2.8rem,5.6vw,5.4rem)] leading-[0.92] font-extrabold tracking-[-0.045em]">
        <label htmlFor="landing-pin">Join tonight&rsquo;s quiz.</label>
      </h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex items-center gap-2 rounded-pill border-2 border-ink-900 bg-white p-1.5 pl-6 shadow-[0_6px_0_var(--ink-900)] focus-within:shadow-[0_6px_0_var(--ink-900),0_0_0_5px_var(--pink-500)]">
        <input
          ref={inputRef}
          id="landing-pin"
          onFocus={caretToEnd}
          name="pin"
          inputMode="numeric"
          autoComplete="off"
          enterKeyHint="go"
          required
          pattern="\d{3} ?\d{3}"
          placeholder="123 456"
          aria-describedby="landing-pin-hint landing-pin-error"
          aria-invalid={hasError}
          value={formatPin(pin)}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, "").slice(0, PIN_LENGTH));
            setShowError(false);
          }}
          className="h-14 min-w-0 flex-1 bg-transparent font-display text-[clamp(1.6rem,4vw,2.4rem)] font-extrabold tracking-[0.12em] text-ink-900 tabular-nums outline-none placeholder:text-ink-400 min-[860px]:h-16"
        />
        <button
          type="submit"
         
          // Re-mounting on completion replays the "ready" wiggle each time the sixth digit goes in.
          key={isComplete ? "ready" : "waiting"}
          className={cn(
            "inline-flex h-14 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-indigo-700 px-7 font-display text-lg font-extrabold text-white transition-[background-color,translate] duration-150 hover:bg-indigo-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-pink-500 active:translate-y-0.5 min-[860px]:h-16 min-[860px]:px-9",
            isComplete && "motion-safe:animate-[landing-ready_450ms_ease-out]",
          )}
        >
          Join
        </button>
      </div>
      <p id="landing-pin-error" aria-live="polite" className={hasError ? "font-bold text-balance text-danger" : "sr-only"}>
        {hasError ? "Enter all six digits from the venue screen." : ""}
      </p>
      <p id="landing-pin-hint" className="text-ink-600">
        Type the PIN shown on the venue screen.
      </p>
      </div>
    </form>
  );
}
