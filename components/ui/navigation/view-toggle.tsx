"use client"

import { useSyncExternalStore } from "react"
import { BulletListIcon, CardsViewIcon } from "@/components/icons"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group"

export type ViewMode = "cards" | "list"

const listeners = new Set<() => void>()
const storageKey = (page: string) => `view:${page}`

function read(page: string, fallback: ViewMode): ViewMode {
  try {
    const stored = localStorage.getItem(storageKey(page))
    return stored === "cards" || stored === "list" ? stored : fallback
  } catch {
    return fallback
  }
}

/**
 * List (the default) or cards for one page, remembered on this device. Every list on the page that uses the same
 * key follows the one switch. Before the browser has read the choice, the page's default shows.
 */
export function useViewMode(page: string, fallback: ViewMode = "list"): [ViewMode, (mode: ViewMode) => void] {
  const mode = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => read(page, fallback),
    () => fallback,
  )
  const setMode = (next: ViewMode) => {
    try {
      localStorage.setItem(storageKey(page), next)
    } catch {
      // Not remembered, but the switch still works below.
    }
    listeners.forEach((listener) => listener())
  }
  return [mode, setMode]
}

/** The List / Cards switch, icons with spoken labels. */
export function ViewToggle({ value, onChange, label = "View" }: Readonly<{ value: ViewMode; onChange: (mode: ViewMode) => void; label?: string }>) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(values: string[]) => {
        const next = values.at(-1)
        if (next === "cards" || next === "list") onChange(next)
      }}
      className="gap-0.5 rounded-pill bg-ink-100 p-1"
    >
      <ToggleGroupItem value="list" size="sm" aria-label="List" title="List" className="rounded-pill px-2.5 text-ink-600 data-pressed:bg-white data-pressed:text-ink-900 data-pressed:shadow-sm">
        <BulletListIcon aria-hidden className="size-4.5" />
      </ToggleGroupItem>
      <ToggleGroupItem value="cards" size="sm" aria-label="Cards" title="Cards" className="rounded-pill px-2.5 text-ink-600 data-pressed:bg-white data-pressed:text-ink-900 data-pressed:shadow-sm">
        <CardsViewIcon aria-hidden className="size-4.5" />
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
