"use client"

import type * as React from "react"
import { FiltersIcon } from "@/components/icons"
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

export { FiltersPopover }
