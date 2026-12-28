"use client"

import type * as React from "react"
import { SearchIcon } from "@/components/icons"
import { Input } from "@/components/ui/inputs/input"
import { cn } from "@/lib/utils"

type SearchFieldProps = Omit<React.ComponentProps<typeof Input>, "type" | "id"> & {
  id: string
  label: string
}

function SearchField({ id, label, className, ...props }: Readonly<SearchFieldProps>) {
  return (
    <div className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1", className)}>
      <label htmlFor={id} className="w-max text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-600" />
        <Input id={id} type="search" className="pl-9" {...props} />
      </div>
    </div>
  )
}

export { SearchField }
