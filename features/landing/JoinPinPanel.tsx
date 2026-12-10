"use client";

import { type FormEvent, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const PIN_LENGTH = 6;

const subscribeToNothing = () => () => {};

/** "482913" as "482 913", the way the venue screen shows it. */
function formatPin(digits: string): string {
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

/**
 * The landing page's join box: type the PIN from the venue screen and go to /join with it filled in,
 * where the team picks a name and an avatar. A plain GET form, so it works before JavaScript loads.
 * Join lights up once the PIN is complete.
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
      aria-labelledby="join-title"
      className="mx-auto grid w-full max-w-[56rem] gap-5 rounded-xl border-(length:--outline-width) border-ink-900 bg-pink-200 px-5 py-7 shadow-[0_var(--lift)_0_var(--shadow-pink)] min-[860px]:gap-6 min-[860px]:px-10 min-[860px]:py-10 motion-safe:animate-[landing-drop_700ms_cubic-bezier(0.16,1,0.3,1)_both]"
    >
      <div className="grid gap-1 text-center">
        <h1 id="join-title" className="font-display text-[clamp(2rem,5.5vw,3.25rem)] leading-none font-extrabold tracking-[-0.025em]">
          Join a game
        </h1>
        <label htmlFor="landing-pin" className="text-[clamp(1.05rem,2.4vw,1.3rem)] font-bold text-ink-700">
          Enter the PIN on the venue screen
        </label>
      </div>

      <div className="grid gap-4 min-[640px]:grid-cols-[minmax(0,1fr)_auto] min-[640px]:items-start">
        <div className="grid gap-3">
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
            className="h-[clamp(5rem,14vw,6.5rem)] w-full rounded-pill border-(length:--outline-width) border-ink-900 bg-white px-6 text-center font-display text-[clamp(2.75rem,9vw,4.5rem)] font-extrabold tracking-[0.1em] text-ink-900 tabular-nums shadow-[inset_0_4px_0_var(--ink-100)] placeholder:text-ink-600 outline-2 outline-transparent focus-visible:shadow-[inset_0_4px_0_var(--ink-100),0_0_0_5px_var(--pink-500)]"
          />
          <p id="landing-pin-error" aria-live="polite" className={hasError ? "text-center font-bold text-balance text-danger" : "sr-only"}>
            {hasError ? "Enter all six digits from the venue screen." : ""}
          </p>
          <p id="landing-pin-hint" className="sr-only">
            Six digits. Your host shows the PIN on the venue screen.
          </p>
        </div>
        <button
          type="submit"
          // Re-mounting on completion replays the "ready" wiggle each time the sixth digit goes in.
          key={isComplete ? "ready" : "waiting"}
          className={cn(
            "inline-flex h-[clamp(5rem,14vw,6.5rem)] cursor-pointer items-center justify-center rounded-pill border-(length:--outline-width) border-ink-900 px-10 font-display text-[clamp(1.6rem,4.5vw,2rem)] font-extrabold transition-[background-color,box-shadow,translate] duration-150 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-pink-500 active:translate-y-1 active:shadow-none",
            isComplete
              ? "bg-magenta-700 text-white shadow-[0_var(--lift)_0_var(--ink-900)] motion-safe:animate-[landing-ready_450ms_ease-out]"
              : "bg-white text-ink-900 shadow-[0_var(--lift)_0_var(--shadow-neutral)] hover:bg-ink-50",
          )}
        >
          Join
        </button>
      </div>
    </form>
  );
}
