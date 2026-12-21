"use client"

import * as React from "react"
import { CalendarIcon, ChevronDownIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/dates/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popovers/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group"
import { cn } from "@/lib/utils"

/** Dates as "YYYY-MM-DD"; either end may be open. */
export type DateRange = { from?: string; to?: string }

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const fromIso = (iso?: string) => (iso ? new Date(`${iso}T12:00:00`) : undefined)
const short = (iso: string) => fromIso(iso)!.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

export function describeRange({ from, to }: DateRange): string {
  if (from && to) return from === to ? short(from) : `${short(from)} – ${short(to)}`
  if (from) return `From ${short(from)}`
  if (to) return `Up to ${short(to)}`
  return "All dates"
}

/** Two months side by side need room; phones get one. */
function useIsWide() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.("(min-width: 700px)")
      query?.addEventListener("change", onChange)
      return () => query?.removeEventListener("change", onChange)
    },
    () => window.matchMedia?.("(min-width: 700px)").matches ?? true,
    () => true
  )
}

type DateRangePickerProps = {
  value: DateRange
  onValueChange: (value: DateRange) => void
  /** Years to offer as one-tap filters, newest first, e.g. the years that have quizzes. */
  years?: string[]
  className?: string
  label?: string
}

/** Filter by a range of dates: quick picks, or any two days on the calendar. */
function DateRangePicker({ value, onValueChange, years = [], className, label = "Date range" }: Readonly<DateRangePickerProps>) {
  const [isOpen, setIsOpen] = React.useState(false)
  const isSet = !!(value.from || value.to)
  const today = React.useMemo(() => new Date(), [])
  const isWide = useIsWide()
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={`${label}: ${describeRange(value)}`}
        className={cn(
          "flex h-(--control-height) cursor-pointer items-center gap-2 rounded-md border-[1.5px] border-(--color-border-control) bg-white px-3.5 text-base whitespace-nowrap text-ink-900 outline-none hover:border-ink-900 focus-visible:border-(--color-focus-ring) focus-visible:ring-3 focus-visible:ring-(--color-focus-ring)/25 data-popup-open:border-(--color-focus-ring)",
          className
        )}
      >
        <CalendarIcon aria-hidden className="size-4.5 text-ink-600" />
        <span className={cn(!isSet && "text-ink-600")}>{describeRange(value)}</span>
        <ChevronDownIcon aria-hidden className="ml-auto size-4 text-ink-600" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto max-w-[calc(100vw-1.5rem)] gap-0 p-0">
        {years.length > 0 && (
          <div className="grid gap-1.5 border-b border-ink-200 p-3">
            <span id="date-range-years" className="text-xs font-bold text-ink-600">
              Year
            </span>
            <ToggleGroup
              aria-labelledby="date-range-years"
              value={years.filter((year) => value.from === `${year}-01-01` && value.to === `${year}-12-31`)}
              onValueChange={(selected: string[]) => {
                const year = selected.at(-1)
                onValueChange(year ? { from: `${year}-01-01`, to: `${year}-12-31` } : {})
              }}
              className="flex-wrap gap-1.5"
            >
              {years.map((year) => (
                <ToggleGroupItem
                  key={year}
                  value={year}
                  size="sm"
                  className="min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:border-(--color-border-control) hover:bg-white data-pressed:border-indigo-700 data-pressed:bg-indigo-700 data-pressed:text-white"
                >
                  {year}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        )}
        <div className="p-2">
          <Calendar
            mode="range"
            numberOfMonths={isWide ? 2 : 1}
            weekStartsOn={1}
            defaultMonth={fromIso(value.from) ?? new Date(today.getFullYear(), today.getMonth() - (isWide ? 1 : 0), 1)}
            selected={{ from: fromIso(value.from), to: fromIso(value.to) }}
            onSelect={(range) => onValueChange({ from: range?.from ? toIso(range.from) : undefined, to: range?.to ? toIso(range.to) : undefined })}
          />
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-ink-200 px-3 py-2">
          <Button variant="outline" size="sm" disabled={!isSet} onClick={() => onValueChange({})}>
            Clear
          </Button>
          <Button size="sm" onClick={() => setIsOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { DateRangePicker }
