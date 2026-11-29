"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AppGuardContext, DialogGuardContext } from "./context"
import type { AskToDiscard } from "./types"

/** Registers an editor: while `isDirty` is true, leaving the page (or closing its dialog) asks first. */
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

/** The same as useUnsavedChanges, for a place where a hook can't go (e.g. inside a dialog its owner renders). */
export function UnsavedChanges({ isDirty }: Readonly<{ isDirty: boolean }>) {
  useUnsavedChanges(isDirty)
  return null
}

/** Asks before throwing work away in-page (e.g. "Choose another file"); resolves true when it's fine to go ahead. */
export function useConfirmDiscard(): AskToDiscard {
  const app = React.useContext(AppGuardContext)
  const dialog = React.useContext(DialogGuardContext)
  return React.useCallback(async () => {
    if (app) return app.confirmDiscard()
    return dialog?.isDirty() ? dialog.ask() : true
  }, [app, dialog])
}

/** Asks before something that leaves the page outside a link (sign out, switching organization); true means go ahead. */
export function useConfirmLeave(): AskToDiscard {
  const app = React.useContext(AppGuardContext)
  const askToDiscard = useConfirmDiscard()
  return app ? app.confirmLeave : askToDiscard
}

/** router.push and router.replace that ask first while something is unsaved. */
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
