"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { AppGuardContext } from "./context"
import { useBackButtonGuard } from "./back-guard"
import { useDiscardPrompt } from "./discard-dialog"
import { interceptedHref } from "./link-interception"
import { useRegistry } from "./registry"
import type { AppGuard, AskToDiscard } from "./types"

export function UnsavedChangesProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAnyDirty, setIsAnyDirty] = React.useState(false)
  const registry = useRegistry(setIsAnyDirty)
  const prompt = useDiscardPrompt()
  const hosts = React.useRef<AskToDiscard[]>([])
  const isLeaving = React.useRef(false)
  const passNextClick = React.useRef(false)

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

  useBackButtonGuard(isAnyDirty, pathname, registry, guard)

  React.useEffect(() => {
    isLeaving.current = false
  }, [pathname])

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

  return (
    <AppGuardContext.Provider value={guard}>
      {children}
      {prompt.element}
    </AppGuardContext.Provider>
  )
}
