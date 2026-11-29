"use client"

import * as React from "react"
import { AppGuardContext, DialogGuardContext } from "./context"
import { useDiscardPrompt } from "./discard-dialog"
import { useRegistry } from "./registry"
import type { DialogGuard } from "./types"

/**
 * For components/ui/dialog: closing (Escape, outside click, Cancel, X) asks first while an editor inside is dirty.
 * Returns the context to provide, a close check, and the nested confirm to render inside the popup.
 */
export function useDialogGuard() {
  const app = React.useContext(AppGuardContext)
  const registry = useRegistry()
  const prompt = useDiscardPrompt()
  const context = React.useMemo<DialogGuard>(
    () => ({
      ...registry,
      ask: prompt.ask,
      registerHost: () => app?.pushConfirmHost(prompt.ask) ?? (() => {}),
    }),
    [registry, prompt.ask, app],
  )
  return { context, isDirty: registry.isDirty, ask: prompt.ask, isAsking: prompt.isAsking, confirmElement: prompt.element }
}

export function DialogGuardProvider({ value, children }: Readonly<{ value: DialogGuard; children: React.ReactNode }>) {
  return <DialogGuardContext.Provider value={value}>{children}</DialogGuardContext.Provider>
}

/** Rendered inside the dialog popup: while it's open, leaving the page asks here, inside the dialog. */
export function DialogGuardHost({ children }: Readonly<{ children: React.ReactNode }>) {
  const dialog = React.useContext(DialogGuardContext)
  React.useEffect(() => dialog?.registerHost(), [dialog])
  return children
}
