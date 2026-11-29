"use client"

import * as React from "react"
import { formSnapshot, valuesSnapshot } from "@/lib/forms/dirtiness"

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
