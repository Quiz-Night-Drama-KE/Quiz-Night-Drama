"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/icons"
import { DialogGuardHost, DialogGuardProvider, useDialogGuard } from "@/components/ui/unsaved-changes"

const DialogConfirmContext = React.createContext<React.ReactNode>(null)

/**
 * A dialog that asks "Discard unsaved changes?" before closing (Escape, outside click, Cancel, X)
 * while an editor inside it has registered unsaved changes. Closing it from code (e.g. after a save) never asks.
 */
function Dialog({ onOpenChange, actionsRef, ...props }: Readonly<DialogPrimitive.Root.Props>) {
  const guard = useDialogGuard()
  const ownActions = React.useRef<DialogPrimitive.Root.Actions>(null)
  const actions = actionsRef ?? ownActions
  const isDiscarding = React.useRef(false)
  const handleOpenChange: NonNullable<DialogPrimitive.Root.Props["onOpenChange"]> = (open, details) => {
    if (!open && guard.isDirty() && !isDiscarding.current) {
      details.cancel()
      if (guard.isAsking()) return
      void guard.ask().then((discard) => {
        if (!discard) return
        isDiscarding.current = true
        actions.current?.close()
      })
      return
    }
    isDiscarding.current = false
    onOpenChange?.(open, details)
  }
  return (
    <DialogGuardProvider value={guard.context}>
      <DialogConfirmContext.Provider value={guard.confirmElement}>
        <DialogPrimitive.Root data-slot="dialog" actionsRef={actions} onOpenChange={handleOpenChange} {...props} />
      </DialogConfirmContext.Provider>
    </DialogGuardProvider>
  )
}

function DialogTrigger({ ...props }: Readonly<DialogPrimitive.Trigger.Props>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: Readonly<DialogPrimitive.Portal.Props>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: Readonly<DialogPrimitive.Close.Props>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: Readonly<DialogPrimitive.Backdrop.Props>) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-ink-900/40 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          // A bottom sheet on phones; a centred dialog from 860px.
          "fixed inset-x-0 bottom-0 z-50 grid max-h-[94dvh] w-full gap-4 overflow-y-auto rounded-t-lg bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-ink-900 shadow-overlay duration-200 outline-none data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom",
          "min-[860px]:inset-auto min-[860px]:top-1/2 min-[860px]:left-1/2 min-[860px]:max-h-[calc(100dvh-2rem)] min-[860px]:w-[min(720px,calc(100vw-1.5rem))] min-[860px]:-translate-x-1/2 min-[860px]:-translate-y-1/2 min-[860px]:rounded-lg min-[860px]:p-6 min-[860px]:data-open:slide-in-from-bottom-0 min-[860px]:data-open:zoom-in-95 min-[860px]:data-closed:slide-out-to-bottom-0 min-[860px]:data-closed:zoom-out-95",
          className
        )}
        {...props}
      >
        <DialogGuardHost>{children}</DialogGuardHost>
        <DialogConfirmContext.Consumer>{(confirm) => confirm}</DialogConfirmContext.Consumer>
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3"
                size="icon"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "sticky -bottom-4 -mx-4 -mb-4 flex flex-col-reverse gap-2 border-t border-(--color-border-subtle) bg-white px-4 pt-3 pb-1 min-[860px]:-bottom-6 min-[860px]:-mx-6 min-[860px]:-mb-6 min-[860px]:flex-row min-[860px]:items-center min-[860px]:justify-end min-[860px]:px-6 [&>*]:w-full min-[860px]:[&>*]:w-auto",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: Readonly<DialogPrimitive.Title.Props>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "pr-10 font-display text-2xl leading-tight font-extrabold tracking-[-0.01em]",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: Readonly<DialogPrimitive.Description.Props>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-ink-600 *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
