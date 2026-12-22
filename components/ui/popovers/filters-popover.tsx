"use client"

import type * as React from "react"
import { FiltersIcon, XIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/feedback/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popovers/popover"

/** The "Filters" button beside a list's search, with how many filters are on, opening the filter fields. */
function FiltersPopover({ activeCount, children }: Readonly<{ activeCount: number; children: React.ReactNode }>) {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" className="mb-(--lift) shrink-0" />}>
        <FiltersIcon aria-hidden />
        Filters
        {activeCount > 0 && (
          <Chip variant="info" className="tabular-nums" aria-label={`${activeCount} on`}>
            {activeCount}
          </Chip>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(20rem,calc(100vw-1.5rem))] gap-3 p-3">
        {children}
      </PopoverContent>
    </Popover>
  )
}

type FilterChip = { key: string; label: string }

/** The filters that are on, each a chip that turns it off, then "Clear all". Sits beside the result count. */
function FilterChips({ chips, onRemove, onClearAll }: Readonly<{ chips: FilterChip[]; onRemove: (key: string) => void; onClearAll?: () => void }>) {
  return (
    <>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemove(chip.key)}
          aria-label={`Remove ${chip.label}`}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-pill bg-indigo-100 px-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)"
        >
          {chip.label}
          <XIcon aria-hidden className="size-3.5" />
        </button>
      ))}
      {onClearAll && (
        <Button variant="link" size="sm" className="px-0" onClick={onClearAll}>
          Clear all
        </Button>
      )}
    </>
  )
}

export { FilterChips, FiltersPopover, type FilterChip }
