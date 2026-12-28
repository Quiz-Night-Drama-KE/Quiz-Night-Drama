"use client"

import * as React from "react"
import { AppGuardContext, DialogGuardContext } from "./context"
import { useDiscardPrompt } from "./discard-dialog"
import { useRegistry } from "./registry"
import type { DialogGuard } from "./types"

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

export function DialogGuardHost({ children }: Readonly<{ children: React.ReactNode }>) {
  const dialog = React.useContext(DialogGuardContext)
  React.useEffect(() => dialog?.registerHost(), [dialog])
  return children
}
