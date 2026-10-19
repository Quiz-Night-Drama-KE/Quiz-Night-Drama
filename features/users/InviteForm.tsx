"use client";

import { useActionState, useState } from "react";
import { CheckIcon, MailIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FormMessage } from "@/features/auth/FormMessage";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import { inviteMember, type InviteState } from "./inviteActions";

const ROLE_HINTS: Partial<Record<Role, string>> = {
  host: "Plans and runs quiz nights.",
  admin: "Also invites and removes hosts.",
};

/** Invite by email, choosing a role the viewer is allowed to give. */
export function InviteForm({ roles }: Readonly<{ roles: Role[] }>) {
  const [state, formAction, isPending] = useActionState<InviteState, FormData>(inviteMember, {});
  const [role, setRole] = useState<Role>(roles.includes("host") ? "host" : roles[0]);
  return (
    <section aria-labelledby="invite-heading" className="grid gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
      <div className="grid gap-1">
        <h2 id="invite-heading" className="flex items-center gap-2 font-display text-lg font-extrabold">
          <MailIcon aria-hidden className="size-5 text-indigo-700" />
          Invite someone
        </h2>
        <p className="text-sm text-ink-600">They’ll get an email to join. Invitations expire after 7 days.</p>
      </div>
      {/* A new key after each send clears the email field. */}
      <form key={state.sentCount ?? 0} action={formAction} noValidate className="grid gap-3 min-[700px]:grid-cols-[minmax(0,1fr)_auto] min-[700px]:items-end">
        <Field>
          <FieldLabel htmlFor="invite-email">Email address</FieldLabel>
          <Input id="invite-email" name="email" type="email" inputMode="email" autoComplete="off" placeholder="name@example.com" />
        </Field>
        <input type="hidden" name="role" value={role} />
        {roles.length > 1 && (
          <div className="grid gap-1.5 min-[700px]:col-span-2 min-[700px]:row-start-2">
            <span id="invite-role-label" className="text-sm font-bold">
              Role
            </span>
            <ToggleGroup aria-labelledby="invite-role-label" value={[role]} onValueChange={(values: string[]) => values[0] && setRole(values[0] as Role)} className="flex-wrap gap-1.5">
              {roles.map((option) => (
                <ToggleGroupItem key={option} value={option} size="sm">
                  {ROLE_LABELS[option]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-sm text-ink-600">{ROLE_HINTS[role]}</p>
          </div>
        )}
        <Button type="submit" disabled={isPending} className="min-[700px]:row-start-1 min-[700px]:col-start-2">
          {isPending ? "Sending…" : `Invite as ${ROLE_LABELS[role].toLowerCase()}`}
        </Button>
      </form>
      <FormMessage>{state.error}</FormMessage>
      {state.message && (
        <p role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
          <CheckIcon aria-hidden className="size-4" />
          {state.message}
        </p>
      )}
    </section>
  );
}
