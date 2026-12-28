"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AppGuardContext, DialogGuardContext } from "./context"
import type { AskToDiscard } from "./types"

export function useUnsavedChanges(isDirty: boolean): void {
  const id = React.useId()
  const app = React.useContext(AppGuardContext)
  const dialog = React.useContext(DialogGuardContext)
  React.useEffect(() => {
    app?.setDirty(id, isDirty)
    dialog?.setDirty(id, isDirty)
  }, [app, dialog, id, isDirty])
  React.useEffect(
    () => () => {
      app?.remove(id)
      dialog?.remove(id)
    },
    [app, dialog, id],
  )
}

export function UnsavedChanges({ isDirty }: Readonly<{ isDirty: boolean }>) {
  useUnsavedChanges(isDirty)
  return null
}

export function useConfirmDiscard(): AskToDiscard {
  const app = React.useContext(AppGuardContext)
  const dialog = React.useContext(DialogGuardContext)
  return React.useCallback(async () => {
    if (app) return app.confirmDiscard()
    return dialog?.isDirty() ? dialog.ask() : true
  }, [app, dialog])
}

export function useConfirmLeave(): AskToDiscard {
  const app = React.useContext(AppGuardContext)
  const askToDiscard = useConfirmDiscard()
  return app ? app.confirmLeave : askToDiscard
}

export function useGuardedRouter() {
  const router = useRouter()
  const confirmDiscard = useConfirmLeave()
  return React.useMemo(
    () => ({
      push: async (href: string) => (await confirmDiscard()) && (router.push(href), true),
      replace: async (href: string) => (await confirmDiscard()) && (router.replace(href), true),
    }),
    [router, confirmDiscard],
  )
}
