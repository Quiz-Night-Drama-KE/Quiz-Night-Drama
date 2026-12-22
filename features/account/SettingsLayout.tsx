"use client";

import { useActionState, useRef, useState } from "react";
import { CheckIcon, type AppIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useFormDirty, useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { FormState } from "./actions";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

/** A group of related settings, e.g. "Account details" or "Security": a heading and a rule, no box, so cards don't nest. */
export function SettingsGroup({ id, title, description, children }: Readonly<{ id: string; title: string; description: string; children: React.ReactNode }>) {
  return (
    <section id={id} aria-labelledby={`${id}-group`} className="scroll-mt-24 grid gap-2 border-t-2 border-ink-900 pt-5">
      <div className="grid gap-1">
        <h2 id={`${id}-group`} className="font-display text-xl font-extrabold">
          {title}
        </h2>
        <p className="text-[0.92rem] text-ink-600">{description}</p>
      </div>
      {children}
    </section>
  );
}

/** One settings section: what it is on the left, the form on the right (stacked on phones). */
export function SettingsSection({ id, icon: Icon, title, description, children }: Readonly<{ id: string; icon: AppIcon; title: string; description: string; children: React.ReactNode }>) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 grid gap-4 border-t border-ink-200 py-8 first:border-t-0 first:pt-2 min-[860px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] min-[860px]:gap-10">
      <div className="grid content-start gap-1.5">
        <h3 id={`${id}-heading`} className="flex items-center gap-2 font-display text-lg font-extrabold">
          <Icon aria-hidden className="size-5 text-indigo-700" />
          {title}
        </h3>
        <p className="max-w-[40ch] text-[0.92rem] text-ink-600">{description}</p>
      </div>
      {/* One right-hand column, so a note above a card (e.g. an email change in progress) stacks with it instead of taking a grid cell. */}
      <div className="grid min-w-0 content-start gap-3">{children}</div>
    </section>
  );
}

type CardFormProps = {
  action: (formData: FormData) => void;
  state: FormState;
  isPending: boolean;
  isDirty: boolean;
  hint?: string;
  submitLabel: string;
  pendingLabel: string;
  children: React.ReactNode;
};

/**
 * A form card with a footer hint and a save button that stays disabled until something changes.
 * Leaving with values that differ from the last save asks first.
 */
export function CardForm({ action, state, isPending, isDirty, hint, submitLabel, pendingLabel, children }: Readonly<CardFormProps>) {
  const formRef = useRef<HTMLFormElement>(null);
  useUnsavedChanges(useFormDirty(formRef, { resetKey: state.savedCount ?? 0 }));
  return (
    <form ref={formRef} action={action} noValidate className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      <div className="grid gap-4 p-4 min-[860px]:p-5">
        {children}
        {state.error && <FormMessage>{state.error}</FormMessage>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 bg-ink-50 px-4 py-3 min-[860px]:px-5">
        {state.message && !isDirty ? (
          <p role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
            <CheckIcon aria-hidden className="size-4" />
            {state.message}
          </p>
        ) : (
          <p className="text-sm text-ink-600">{hint}</p>
        )}
        <Button type="submit" size="sm" disabled={!isDirty || isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Tracks whether a form differs from what was last saved. A successful save resets it. */
export function useDirtyForm(action: Action) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(action, {});
  const [dirtyFor, setDirtyFor] = useState<number | null>(null);
  const isDirty = dirtyFor === (state.savedCount ?? 0);
  const markDirty = () => setDirtyFor(state.savedCount ?? 0);
  return { state, formAction, isPending, isDirty, markDirty };
}
