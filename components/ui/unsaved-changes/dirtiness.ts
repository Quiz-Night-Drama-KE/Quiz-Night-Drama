"use client"

import * as React from "react"
import { formSnapshot, valuesSnapshot } from "@/lib/forms/dirtiness"

type DirtinessOptions = {
  resetKey?: unknown
}

export function useValuesDirty(values: unknown, { resetKey }: DirtinessOptions = {}): boolean {
  const current = valuesSnapshot(values)
  const [baseline, setBaseline] = React.useState({ snapshot: current, resetKey })
  if (!Object.is(baseline.resetKey, resetKey)) {
    setBaseline({ snapshot: current, resetKey })
    return false
  }
  return current !== baseline.snapshot
}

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
      // fact: React and custom widgets apply a change, or a form reset, after this event fires.
      timer = setTimeout(() => {
        if (formRef.current === form && form.isConnected) setIsDirty(formSnapshot(form, ignored) !== baseline)
      }, 0)
    }
    const events = ["input", "change", "reset"] as const
    events.forEach((type) => form.addEventListener(type, check))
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
