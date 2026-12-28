"use client"

import * as React from "react"
import { Checkbox } from "@/components/ui/inputs/checkbox"
import { cn } from "@/lib/utils"

type ListPanelProps = {
  label?: string
  header?: React.ReactNode
  notice?: React.ReactNode
  className?: string
  children: React.ReactNode
}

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

function ListPanelHeader({ className, children }: Readonly<{ className?: string; children: React.ReactNode }>) {
  return <div className={cn("flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-ink-50 px-3 py-2 min-[860px]:px-4", className)}>{children}</div>
}

type SelectAllProps = {
  ariaLabel: string
  text: string
  checked: boolean
  indeterminate: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  extra?: React.ReactNode
}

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
