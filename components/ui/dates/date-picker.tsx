"use client"

import * as React from "react"
import { CalendarIcon } from "@/components/icons"
import { Calendar } from "@/components/ui/dates/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popovers/popover"
import { cn } from "@/lib/utils"

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
const fromIso = (iso: string) => (iso ? new Date(`${iso}T12:00:00`) : undefined)
const formatDay = (iso: string) =>
  fromIso(iso)?.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) ?? ""

type DatePickerProps = {
  id: string
  /** Submitted with the surrounding form, as "YYYY-MM-DD". */
  name?: string
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  invalid?: boolean
  describedBy?: string
}

/** A field that opens a calendar. Replaces the browser's date input, which differs on every device. */
function DatePicker({ id, name, value, onValueChange, placeholder = "Pick a date", invalid, describedBy }: Readonly<DatePickerProps>) {
  const [isOpen, setIsOpen] = React.useState(false)
  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(
            "flex h-(--control-height) w-full cursor-pointer items-center gap-2.5 rounded-md border-[1.5px] border-(--color-border-control) bg-white px-3.5 text-left text-base text-ink-900 outline-none hover:border-ink-900 focus-visible:border-(--color-focus-ring) focus-visible:ring-3 focus-visible:ring-(--color-focus-ring)/25 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger",
            !value && "text-ink-400"
          )}
        >
          <CalendarIcon aria-hidden className="size-4.5 text-ink-600" />
          {value ? formatDay(value) : placeholder}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <Calendar
            mode="single"
            selected={fromIso(value)}
            defaultMonth={fromIso(value)}
            weekStartsOn={1}
            onSelect={(date) => {
              if (!date) return
              onValueChange(toIso(date))
              setIsOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      {name && <input type="hidden" name={name} value={value} />}
    </>
  )
}

export { DatePicker }
