"use client"

import * as React from "react"
import type { AppGuard, Registry } from "./types"

const SENTINEL_KEY = "__unsavedChangesSentinel"

export function useBackButtonGuard(isAnyDirty: boolean, pathname: string, registry: Registry, guard: AppGuard): void {
  const ignoreNextPop = React.useRef(false)
  const isOnSentinel = React.useRef(false)

  React.useEffect(() => {
    isOnSentinel.current = !!(window.history.state as Record<string, unknown> | null)?.[SENTINEL_KEY]
  }, [pathname])

  React.useEffect(() => {
    if (!isAnyDirty) {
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
