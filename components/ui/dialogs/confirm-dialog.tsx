"use client"

import * as React from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { CheckIcon, CopyIcon, Trash2Icon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/inputs/input"
import { Notice } from "@/components/ui/feedback/notice"

type ConfirmDialogProps = {
  /** The button that opens the dialog. Leave out when opening it from elsewhere (e.g. a menu item) with open/onOpenChange. */
  trigger?: React.ReactElement
  /** Controlled open state, for dialogs opened from a menu (whose popup unmounts when it closes). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Extra content under the description, e.g. a way to export data first. */
  extra?: React.ReactNode
  /** Shown on the confirm button while working. Default: "Deleting…". */
  pendingLabel?: string
  title: string
  /** Name the thing and the consequence, e.g. "This removes the round and its 8 questions. You can’t undo this." */
  description: string
  confirmLabel: string
  /** Return an error message to keep the dialog open and show it. */
  onConfirm: () => Promise<{ error?: string } | void>
  /** For the most destructive actions: the confirm button stays disabled until this exact text is typed. */
  typeToConfirm?: string
  /** Keeps the confirm button disabled, e.g. while `extra` explains why this can't be done. */
  confirmDisabled?: boolean
}

/** Copies the confirmation text, so it can be pasted instead of selected by hand. */
function CopyButton({ text }: Readonly<{ text: string }>) {
  const [isCopied, setIsCopied] = React.useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      // Clipboard blocked (e.g. an insecure page): the text can still be typed.
    }
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={isCopied ? "Copied" : `Copy “${text}”`} className="h-8 gap-1 px-2 text-sm">
      {isCopied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
      <span aria-live="polite">{isCopied ? "Copied" : "Copy"}</span>
    </Button>
  )
}

/** Every delete asks first (design.md, section 5). Cancel has focus when it opens. */
function ConfirmDialog({ trigger, open, onOpenChange, extra, pendingLabel = "Deleting…", title, description, confirmLabel, onConfirm, typeToConfirm, confirmDisabled = false }: Readonly<ConfirmDialogProps>) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const isOpen = open ?? internalOpen
  const setIsOpen = (next: boolean) => {
    setInternalOpen(next)
    onOpenChange?.(next)
  }
  const [typed, setTyped] = React.useState("")
  const confirmFieldId = React.useId()
  const isConfirmed = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.trim().toLowerCase()
  const [error, setError] = React.useState("")
  const [isPending, startTransition] = React.useTransition()
  const cancelRef = React.useRef<HTMLButtonElement>(null)

  const confirm = () =>
    startTransition(async () => {
      const result = await onConfirm()
      if (result?.error) {
        setError(result.error)
      } else {
        setIsOpen(false)
      }
    })

  return (
    <AlertDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open)
        if (open) {
          setError("")
          setTyped("")
        }
      }}
    >
      {trigger && <AlertDialog.Trigger render={trigger} />}
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink-900/40 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <AlertDialog.Popup
          initialFocus={cancelRef}
          className="fixed top-1/2 left-1/2 z-50 grid w-[min(460px,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg bg-white p-6 text-ink-900 shadow-overlay outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
          <span aria-hidden className="grid size-12 place-items-center rounded-full bg-danger-bg text-danger">
            <Trash2Icon className="size-5" />
          </span>
          <AlertDialog.Title className="font-display text-2xl leading-tight font-extrabold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="text-ink-600">{description}</AlertDialog.Description>
          {extra}
          {typeToConfirm && (
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <label htmlFor={confirmFieldId} className="text-sm font-bold">
                  Type{" "}
                  <span className="rounded-sm border border-ink-200 bg-ink-100 px-1.5 py-0.5 font-mono text-[0.95em] font-bold text-ink-900 select-all">{typeToConfirm}</span>{" "}
                  to confirm
                </label>
                <CopyButton text={typeToConfirm} />
              </div>
              <Input id={confirmFieldId} autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
            </div>
          )}
          {error && (
            <Notice tone="danger" role="alert">
              {error}
            </Notice>
          )}
          <div className="flex flex-col-reverse gap-2 border-t border-ink-200 pt-3 min-[460px]:flex-row min-[460px]:justify-end [&>*]:w-full min-[460px]:[&>*]:w-auto">
            <AlertDialog.Close render={<Button ref={cancelRef} variant="outline" />}>Cancel</AlertDialog.Close>
            <Button variant="destructive-solid" onClick={confirm} disabled={isPending || !isConfirmed || confirmDisabled}>
              {isPending ? pendingLabel : confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

export { ConfirmDialog }
