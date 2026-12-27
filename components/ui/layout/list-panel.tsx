"use client"

import * as React from "react"
import { Checkbox } from "@/components/ui/inputs/checkbox"
import { cn } from "@/lib/utils"

type ListPanelProps = {
  /** Names the list for screen readers, e.g. "Your questions". */
  label?: string
  /** A bar above the rows: select-all and bulk actions, or a group's heading. */
  header?: React.ReactNode
  /** Shown above the rows, under the header (a notice or an error). */
  notice?: React.ReactNode
  className?: string
  children: React.ReactNode
}

/** The frame every list of rows uses: a white box with an ink border and offset shadow, an optional header bar, and rows split by hairlines. Each row is an `<li>`. */
function ListPanel({ label, header, notice, className, children }: Readonly<ListPanelProps>) {
  return (
    <div className={cn("overflow-hidden rounded-xl surface-ink", className)}>
      {header}
      {notice}
      <ul aria-label={label} className="divide-y divide-ink-100">
        {children}
      </ul>
    </div>
  )
}

/** The grey bar at the top of a list panel. */
function ListPanelHeader({ className, children }: Readonly<{ className?: string; children: React.ReactNode }>) {
  return <div className={cn("flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-ink-50 px-3 py-2 min-[860px]:px-4", className)}>{children}</div>
}

type SelectAllProps = {
  /** The checkbox's name, e.g. "Select all venues". */
  ariaLabel: string
  /** What the label says now, e.g. "Select all (12)" or "3 selected". */
  text: string
  checked: boolean
  indeterminate: boolean
  onCheckedChange: (checked: boolean) => void
  /** Nothing to select: the checkbox is off and its label muted. */
  disabled?: boolean
  /** Beside the label, e.g. a "Select all 240 questions" link. */
  extra?: React.ReactNode
}

/** The select-all checkbox and its live count, at the start of a list panel's header. */
function SelectAll({ ariaLabel, text, checked, indeterminate, onCheckedChange, disabled, extra }: Readonly<SelectAllProps>) {
  const id = React.useId()
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} aria-label={ariaLabel} checked={checked} indeterminate={indeterminate} disabled={disabled} onCheckedChange={onCheckedChange} />
      <label htmlFor={id} className={cn("text-sm font-medium", disabled ? "text-ink-600" : "cursor-pointer")} aria-live="polite">
        {text}
      </label>
      {extra}
    </div>
  )
}

export { ListPanel, ListPanelHeader, SelectAll }
