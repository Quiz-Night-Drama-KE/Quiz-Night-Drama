"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/fields/form-fields";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { joinGame, rejoinTeam, type JoinState } from "../actions";

/** A few of the team characters, tilted like stickers, so the first screen feels like a game night. */
const CAST = [
  { avatar: 3, colour: 0, tilt: "-rotate-8" },
  { avatar: 7, colour: 2, tilt: "rotate-4 -translate-y-1" },
  { avatar: 11, colour: 3, tilt: "-rotate-3" },
  { avatar: 1, colour: 1, tilt: "rotate-6 -translate-y-0.5" },
];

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
  // An error clears once that field is edited; the next result brings its own.
  const [editedFor, setEditedFor] = useState<{ state: JoinState; field?: string }>({ state });
  const errorFor = (field: string) => (state.field === field && !(editedFor.state === state && editedFor.field === field) ? state.error : undefined);
  const edited = (field: string) => setEditedFor({ state, field });
  const pinError = errorFor("pin");
  const nameError = errorFor("name");
  const codeError = errorFor("code");

  return (
    <form action={isRejoin ? rejoinAction : joinAction} noValidate className="grid gap-4">
      <div aria-hidden className="flex justify-center -space-x-2 pt-1">
        {CAST.map((member) => (
          <TeamAvatar key={member.avatar} avatar={member.avatar} colour={member.colour} className={`size-14 border-(length:--outline-width) border-ink-900 ${member.tilt}`} />
        ))}
      </div>
      <div className="grid gap-1 text-center">
        <h1 className="font-display text-[1.6rem] leading-tight font-extrabold">
          {isRejoin ? "Rejoin your team" : "Join the quiz"}
        </h1>
        <p className="text-ink-600">
          {isRejoin
            ? "New phone? Enter the game PIN and your team code. It’s on your team’s old phone, or ask the host."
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
          {
            setPin(event.target.value.replace(/\D/g, "").slice(0, 6));
            edited("pin");
          }
        }
        error={pinError}
        className="h-17 rounded-pill border-3 px-2 min-[360px]:px-3.5 border-ink-900 text-center font-display text-[2rem] font-extrabold tracking-[0.12em] tabular-nums shadow-[inset_0_5px_0_var(--ink-100)]"
      />
      {isRejoin ? (
        <TextField
          key="code"
          id="join-code"
          name="code"
          label="Team code"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={5}
          placeholder="e.g. K7Q2M"
          defaultValue={state.code}
          error={codeError}
          onChange={() => edited("code")}
          className="font-mono"
        />
      ) : (
        <TextField
          key="name"
          id="join-name"
          name="name"
          label="Team name"
          autoComplete="off"
          maxLength={30}
          placeholder="e.g. The Titans"
          defaultValue={state.name}
          error={nameError}
          onChange={() => edited("name")}
        />
      )}
      <FormMessage>{state.field ? undefined : state.error}</FormMessage>
      <Button type="submit" size="lg" disabled={isPending}>
        {isRejoin ? (isPending ? "Rejoining…" : "Rejoin my team") : isPending ? "Joining…" : "Join the game"}
      </Button>
      <Button type="button" variant="link" className="justify-self-center whitespace-normal text-center" onClick={() => setIsRejoin(!isRejoin)}>
        {isRejoin ? "Join as a new team instead" : "Already playing? Rejoin your team"}
      </Button>
    </form>
  );
}
