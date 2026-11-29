"use client"

import * as React from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Button } from "@/components/ui/button"
import type { AskToDiscard } from "./types"

export const DISCARD_TITLE = "Discard unsaved changes?"
export const DISCARD_DESCRIPTION = "You’ve made changes that aren’t saved. If you leave now, they’ll be lost."

/** "Discard unsaved changes?" with Keep editing focused. */
function DiscardChangesDialog({ open, onKeep, onDiscard }: Readonly<{ open: boolean; onKeep: () => void; onDiscard: () => void }>) {
  const keepRef = React.useRef<HTMLButtonElement>(null)
  return (
    <AlertDialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onKeep()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink-900/40" />
        <AlertDialog.Popup
          initialFocus={keepRef}
          className="fixed top-1/2 left-1/2 z-50 grid w-[min(460px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg bg-white p-6 text-ink-900 shadow-overlay outline-none"
        >
          <AlertDialog.Title className="font-display text-2xl leading-tight font-extrabold">{DISCARD_TITLE}</AlertDialog.Title>
          <AlertDialog.Description className="text-ink-600">{DISCARD_DESCRIPTION}</AlertDialog.Description>
          <div className="flex flex-col-reverse gap-2 border-t border-ink-200 pt-3 min-[460px]:flex-row min-[460px]:justify-end [&>*]:w-full min-[460px]:[&>*]:w-auto">
            <AlertDialog.Close render={<Button ref={keepRef} variant="outline" />}>Keep editing</AlertDialog.Close>
            <Button variant="destructive-solid" onClick={onDiscard}>
              Discard and leave
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/** Shows the discard dialog on demand and resolves with the answer; repeat asks share one dialog. */
export function useDiscardPrompt() {
  const [resolve, setResolve] = React.useState<((discard: boolean) => void) | null>(null)
  const pending = React.useRef<Promise<boolean> | null>(null)
  const ask = React.useCallback<AskToDiscard>(() => {
    pending.current ??= new Promise<boolean>((done) => {
      setResolve(() => (discard: boolean) => {
        pending.current = null
        setResolve(null)
        done(discard)
      })
    })
    return pending.current
  }, [])
  const element = <DiscardChangesDialog open={resolve !== null} onKeep={() => resolve?.(false)} onDiscard={() => resolve?.(true)} />
  return { ask, element, isAsking: () => pending.current !== null }
}
