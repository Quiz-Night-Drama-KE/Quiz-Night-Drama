"use client"

import * as React from "react"
import type { AppGuard, Registry } from "./types"

/** Marks our extra history entry, so Back can be caught while something is unsaved. */
const SENTINEL_KEY = "__unsavedChangesSentinel"

/** Back and forward ask before leaving while something is unsaved. */
export function useBackButtonGuard(isAnyDirty: boolean, pathname: string, registry: Registry, guard: AppGuard): void {
  const ignoreNextPop = React.useRef(false)
  const isOnSentinel = React.useRef(false)

  // A new page: work out whether it is the extra entry.
  React.useEffect(() => {
    isOnSentinel.current = !!(window.history.state as Record<string, unknown> | null)?.[SENTINEL_KEY]
  }, [pathname])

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
}
