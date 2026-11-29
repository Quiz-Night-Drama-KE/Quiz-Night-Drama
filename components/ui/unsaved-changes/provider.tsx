"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { AppGuardContext } from "./context"
import { useDiscardPrompt } from "./discard-dialog"
import { interceptedHref } from "./link-interception"
import { useRegistry } from "./registry"
import type { AppGuard, AskToDiscard } from "./types"

/** Marks our extra history entry, so Back can be caught while something is unsaved. */
const SENTINEL_KEY = "__unsavedChangesSentinel"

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
