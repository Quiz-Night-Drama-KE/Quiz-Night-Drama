"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { AuthField, AuthFormState } from "../schema";

type AuthAction = (previous: AuthFormState, formData: FormData) => Promise<AuthFormState>;

/**
 * Runs an auth server action and manages its errors: validate on submit,
 * move focus to the first field with an error, and clear each error as the
 * person starts fixing it.
 */
export function useAuthForm(action: AuthAction) {
  const [state, formAction, isPending] = useActionState(action, {});
  // Fields the person has started fixing, for this result only: a new submission starts fresh.
  const [clearedFor, setClearedFor] = useState<{ result: AuthFormState; fields: Set<AuthField> }>({
    result: state,
    fields: new Set(),
  });
  const cleared = clearedFor.result === state ? clearedFor.fields : new Set<AuthField>();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const firstInvalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    firstInvalid?.focus();
  }, [state]);

  const errorFor = (field: AuthField) => (cleared.has(field) ? undefined : state.errors?.[field]);
  const clearError = (field: AuthField) => () => {
    if (state.errors?.[field] && !cleared.has(field)) {
      setClearedFor({ result: state, fields: new Set(cleared).add(field) });
    }
  };

  return { state, formAction, isPending, formRef, errorFor, clearError };
}
