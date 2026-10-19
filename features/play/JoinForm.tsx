"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";
import { joinGame, type JoinState } from "./actions";

const formatPin = (digits: string) => (digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)}` : digits);

/** Join with the PIN on the venue screen (or from the QR code's link), then a team name. */
export function JoinForm() {
  const pinFromLink = (useSearchParams().get("pin") ?? "").replace(/\D/g, "").slice(0, 6);
  const [state, formAction, isPending] = useActionState<JoinState, FormData>(joinGame, {});
  const [pin, setPin] = useState(pinFromLink);
  const pinError = state.field === "pin" ? state.error : undefined;
  const nameError = state.field === "name" ? state.error : undefined;

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="font-display text-[1.6rem] leading-tight font-extrabold">Join the quiz</h1>
        <p className="text-ink-600">One phone per team. Enter the game PIN shown on the venue screen.</p>
      </div>
      <Field data-invalid={!!pinError}>
        <FieldLabel htmlFor="join-pin">Game PIN</FieldLabel>
        <Input
          id="join-pin"
          name="pin"
          inputMode="numeric"
          autoComplete="off"
          placeholder="000 000"
          value={formatPin(pin)}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
          aria-invalid={!!pinError}
          aria-describedby={pinError ? "join-pin-error" : undefined}
          className="h-17 rounded-pill border-3 border-ink-900 text-center font-display text-[2rem] font-extrabold tracking-[0.12em] tabular-nums shadow-[inset_0_5px_0_var(--ink-100)]"
        />
        <FieldError id="join-pin-error">{pinError}</FieldError>
      </Field>
      <Field data-invalid={!!nameError}>
        <FieldLabel htmlFor="join-name">Team name</FieldLabel>
        <Input
          id="join-name"
          name="name"
          autoComplete="off"
          maxLength={30}
          placeholder="e.g. Quizlamic State"
          defaultValue={state.name}
          aria-invalid={!!nameError}
          aria-describedby={nameError ? "join-name-error" : undefined}
        />
        <FieldError id="join-name-error">{nameError}</FieldError>
      </Field>
      <FormMessage>{state.field ? undefined : state.error}</FormMessage>
      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? "Joining…" : "Join the game"}
      </Button>
    </form>
  );
}
