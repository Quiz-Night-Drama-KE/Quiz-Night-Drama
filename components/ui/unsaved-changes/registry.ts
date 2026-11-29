"use client"

import * as React from "react"
import type { Registry } from "./types"

/** A set of dirty editor ids; `onChange` hears whether any are dirty. */
export function useRegistry(onChange?: (isAnyDirty: boolean) => void): Registry {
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
