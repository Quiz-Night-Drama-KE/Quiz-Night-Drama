"use client"

import * as React from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { formSnapshot, valuesSnapshot } from "@/lib/forms/dirtiness"

export const DISCARD_TITLE = "Discard unsaved changes?"
export const DISCARD_DESCRIPTION = "You’ve made changes that aren’t saved. If you leave now, they’ll be lost."

/** Marks our extra history entry, so Back can be caught while something is unsaved. */
const SENTINEL_KEY = "__unsavedChangesSentinel"

type AskToDiscard = () => Promise<boolean>

type Registry = {
  setDirty: (id: string, isDirty: boolean) => void
  remove: (id: string) => void
}

type AppGuard = Registry & {
  isDirty: () => boolean
  /** Resolves true straight away when nothing is unsaved; otherwise asks. */
  confirmDiscard: AskToDiscard
  /** confirmDiscard for leaving the page: once confirmed, the browser's own prompt stays quiet. */
  confirmLeave: AskToDiscard
  /** An open dialog asks inside itself, so its focus trap and Escape keep working. */
  pushConfirmHost: (ask: AskToDiscard) => () => void
}

const AppGuardContext = React.createContext<AppGuard | null>(null)

type DialogGuard = Registry & { isDirty: () => boolean; registerHost: () => () => void; ask: AskToDiscard }
const DialogGuardContext = React.createContext<DialogGuard | null>(null)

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
function useDiscardPrompt() {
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

/** A set of dirty editor ids; `onChange` hears whether any are dirty. */
function useRegistry(onChange?: (isAnyDirty: boolean) => void) {
  const dirtyIds = React.useRef(new Set<string>())
  const onChangeRef = React.useRef(onChange)
  React.useEffect(() => {
    onChangeRef.current = onChange
  })
  return React.useMemo(() => {
    const update = (id: string, isDirty: boolean) => {
      if (isDirty) dirtyIds.current.add(id)
      else dirtyIds.current.delete(id)
      onChangeRef.current?.(dirtyIds.current.size > 0)
    }
    return {
      setDirty: update,
      remove: (id: string) => update(id, false),
      isDirty: () => dirtyIds.current.size > 0,
    }
  }, [])
}

type ClickLike = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented">

/**
 * The in-app address a link click would go to, or null when the click should be left alone:
 * modifier or middle clicks, new tabs, downloads, other sites (beforeunload covers those), same-page hash links,
 * links to the page you're on, and links marked `data-unsaved-changes-ignore`.
 */
export function interceptedHref(event: ClickLike, anchor: HTMLAnchorElement | null, current: Pick<Location, "href" | "origin" | "pathname" | "search">): string | null {
  if (!anchor || event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  if (anchor.hasAttribute("download") || anchor.closest("[data-unsaved-changes-ignore]")) return null
  const target = anchor.getAttribute("target")
  if (target && target !== "_self") return null
  const raw = anchor.getAttribute("href")
  if (raw === null || raw === "" || raw.startsWith("#")) return null
  let url: URL
  try {
    url = new URL(raw, current.href)
  } catch {
    return null
  }
  if (url.origin !== current.origin || !/^https?:$/.test(url.protocol)) return null
  if (url.pathname === current.pathname && url.search === current.search) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/**
 * Asks before leaving while any editor has unsaved changes: closing or reloading the tab (the browser's own prompt),
 * in-app links and menus, guarded router calls, and Back. Mount once around the signed-in app.
 */
export function UnsavedChangesProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAnyDirty, setIsAnyDirty] = React.useState(false)
  const registry = useRegistry(setIsAnyDirty)
  const prompt = useDiscardPrompt()
  const hosts = React.useRef<AskToDiscard[]>([])
  /** Set once the host chose to leave, so the browser doesn't ask a second time. */
  const isLeaving = React.useRef(false)
  const passNextClick = React.useRef(false)
  const ignoreNextPop = React.useRef(false)
  const isOnSentinel = React.useRef(false)

  const guard = React.useMemo<AppGuard>(
    () => ({
      ...registry,
      confirmDiscard: async () => {
        if (!registry.isDirty()) return true
        const ask = hosts.current.at(-1) ?? prompt.ask
        return ask()
      },
      confirmLeave: async () => {
        if (!registry.isDirty()) return true
        const discard = await (hosts.current.at(-1) ?? prompt.ask)()
        if (discard) isLeaving.current = true
        return discard
      },
      pushConfirmHost: (ask) => {
        hosts.current.push(ask)
        return () => {
          hosts.current = hosts.current.filter((host) => host !== ask)
        }
      },
    }),
    [registry, prompt.ask],
  )

  // A new page: whatever was decided about leaving the last one is done.
  React.useEffect(() => {
    isLeaving.current = false
    isOnSentinel.current = !!(window.history.state as Record<string, unknown> | null)?.[SENTINEL_KEY]
  }, [pathname])

  // Closing or reloading the tab, or a full-page link to another site.
  React.useEffect(() => {
    if (!isAnyDirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isLeaving.current) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [isAnyDirty])

  // In-app links (next/link and plain <a>): capture runs before Link's own click handler.
  React.useEffect(() => {
    if (!isAnyDirty) return
    const onClick = (event: MouseEvent) => {
      if (passNextClick.current) {
        passNextClick.current = false
        return
      }
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null
      const href = interceptedHref(event, anchor, window.location)
      if (!anchor || !href) return
      event.preventDefault()
      event.stopPropagation()
      void guard.confirmLeave().then((discard) => {
        if (!discard) return
        if (anchor.isConnected) {
          // Click it again so the link behaves exactly as it would have (replace, scroll, route handlers).
          passNextClick.current = true
          anchor.click()
        } else {
          router.push(href)
        }
      })
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [isAnyDirty, guard, router])

  // Back and forward: an extra entry for this page means Back first lands on the same address, where we can ask.
  React.useEffect(() => {
    if (!isAnyDirty) {
      // Saved or undone while still on the extra entry: step off it, so one Back press goes back as usual.
      if (isOnSentinel.current && (window.history.state as Record<string, unknown> | null)?.[SENTINEL_KEY]) {
        isOnSentinel.current = false
        ignoreNextPop.current = true
        window.history.back()
      }
      return
    }
    if (isOnSentinel.current) return
    window.history.pushState({ ...(window.history.state as object | null), [SENTINEL_KEY]: true }, "")
    isOnSentinel.current = true
  }, [isAnyDirty])

  React.useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const arrivedOnSentinel = !!(event.state as Record<string, unknown> | null)?.[SENTINEL_KEY]
      const leftSentinel = isOnSentinel.current && !arrivedOnSentinel
      isOnSentinel.current = arrivedOnSentinel
      if (ignoreNextPop.current) {
        ignoreNextPop.current = false
        return
      }
      if (!leftSentinel) return
      if (!registry.isDirty()) {
        // Nothing to lose any more: skip the duplicate entry so one Back press still goes back.
        ignoreNextPop.current = true
        window.history.back()
        return
      }
      window.history.pushState({ ...(window.history.state as object | null), [SENTINEL_KEY]: true }, "")
      isOnSentinel.current = true
      void guard.confirmLeave().then((discard) => {
        if (!discard) return
        ignoreNextPop.current = true
        window.history.go(-2)
      })
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [guard, registry])

  return (
    <AppGuardContext.Provider value={guard}>
      {children}
      {prompt.element}
    </AppGuardContext.Provider>
  )
}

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

type DirtinessOptions = {
  /** Changes when a save succeeds: what's there now becomes the new "saved". */
  resetKey?: unknown
}

/** Whether controlled values differ from the values when it mounted (or last saved). Changing back counts as clean. */
export function useValuesDirty(values: unknown, { resetKey }: DirtinessOptions = {}): boolean {
  const current = valuesSnapshot(values)
  const [baseline, setBaseline] = React.useState({ snapshot: current, resetKey })
  if (!Object.is(baseline.resetKey, resetKey)) {
    setBaseline({ snapshot: current, resetKey })
    return false
  }
  return current !== baseline.snapshot
}

/**
 * Whether a form's values (everything it would submit, hidden inputs from custom widgets included)
 * differ from when it mounted or last saved. `ignore` lists field names that change on their own.
 */
export function useFormDirty(formRef: React.RefObject<HTMLFormElement | null>, { resetKey, ignore = [] }: DirtinessOptions & { ignore?: string[] } = {}): boolean {
  const [isDirty, setIsDirty] = React.useState(false)
  const ignoreKey = ignore.join("\n")
  React.useEffect(() => {
    const form = formRef.current
    if (!form) return
    const ignored = ignoreKey ? ignoreKey.split("\n") : []
    const baseline = formSnapshot(form, ignored)
    setIsDirty(false)
    let timer: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      clearTimeout(timer)
      // After React and custom widgets have applied the change (and after a form reset).
      timer = setTimeout(() => {
        if (formRef.current === form && form.isConnected) setIsDirty(formSnapshot(form, ignored) !== baseline)
      }, 0)
    }
    const events = ["input", "change", "reset"] as const
    events.forEach((type) => form.addEventListener(type, check))
    // Pickers that portal their popups outside the form only update a hidden input: listen wider.
    document.addEventListener("click", check, true)
    document.addEventListener("keyup", check, true)
    const observer = new MutationObserver(check)
    observer.observe(form, { subtree: true, childList: true, attributes: true, attributeFilter: ["value", "name", "disabled"] })
    return () => {
      clearTimeout(timer)
      events.forEach((type) => form.removeEventListener(type, check))
      document.removeEventListener("click", check, true)
      document.removeEventListener("keyup", check, true)
      observer.disconnect()
    }
  }, [formRef, resetKey, ignoreKey])
  return isDirty
}
