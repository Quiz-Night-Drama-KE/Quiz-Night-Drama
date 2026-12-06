"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/form-fields";
import { FormMessage } from "@/features/auth/FormMessage";
import { joinGame, rejoinTeam, type JoinState } from "./actions";

const formatPin = (digits: string) => (digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)}` : digits);

/** Join with the PIN on the venue screen (or from the QR code's link), then a team name. */
export function JoinForm() {
  const pinFromLink = (useSearchParams().get("pin") ?? "").replace(/\D/g, "").slice(0, 6);
  const [joinState, joinAction, isJoining] = useActionState<JoinState, FormData>(joinGame, {});
  const [rejoinState, rejoinAction, isRejoining] = useActionState<JoinState, FormData>(rejoinTeam, {});
  // Rejoining moves a team that's already playing onto this phone, with the code from its old phone.
  const [isRejoin, setIsRejoin] = useState(false);
  const state = isRejoin ? rejoinState : joinState;
  const isPending = isRejoin ? isRejoining : isJoining;
  const [pin, setPin] = useState(pinFromLink);
  const pinError = state.field === "pin" ? state.error : undefined;
  const nameError = state.field === "name" ? state.error : undefined;
  const codeError = state.field === "code" ? state.error : undefined;

  return (
    <form action={isRejoin ? rejoinAction : joinAction} noValidate className="grid gap-4">
      <div className="grid gap-1">
        <h1 className="font-display text-[1.6rem] leading-tight font-extrabold">
          {isRejoin ? "Rejoin your team" : "Join the quiz"}
        </h1>
        <p className="text-ink-600">
          {isRejoin
            ? "New phone? Enter the game PIN and your team code (it’s on your team’s old phone, under the team name)."
            : "One phone per team. Enter the game PIN shown on the venue screen."}
        </p>
      </div>
      <TextField
        id="join-pin"
        name="pin"
        label="Game PIN"
        inputMode="numeric"
        autoComplete="off"
        placeholder="000 000"
        value={formatPin(pin)}
        onChange={(event) =>
          setPin(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
        error={pinError}
        className="h-17 rounded-pill border-3 px-2 min-[360px]:px-3.5 border-ink-900 text-center font-display text-[2rem] font-extrabold tracking-[0.12em] tabular-nums shadow-[inset_0_5px_0_var(--ink-100)]"
      />
      {isRejoin ? (
        <TextField
          id="join-code"
          name="code"
          label="Team code"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={5}
          placeholder="e.g. K7Q2M"
          defaultValue={state.code}
          error={codeError}
          className="font-mono"
        />
      ) : (
        <TextField
          id="join-name"
          name="name"
          label="Team name"
          autoComplete="off"
          maxLength={30}
          placeholder="e.g. The Titans"
          defaultValue={state.name}
          error={nameError}
        />
      )}
      <FormMessage>{state.field ? undefined : state.error}</FormMessage>
      <Button type="submit" size="lg" disabled={isPending}>
        {isRejoin ? (isPending ? "Rejoining…" : "Rejoin my team") : isPending ? "Joining…" : "Join the game"}
      </Button>
      <Button type="button" variant="ghost" className="w-full min-w-0 whitespace-normal text-center" onClick={() => setIsRejoin(!isRejoin)}>
        {isRejoin ? "Join as a new team instead" : "Already playing? Rejoin your team on this phone"}
      </Button>
    </form>
  );
}
