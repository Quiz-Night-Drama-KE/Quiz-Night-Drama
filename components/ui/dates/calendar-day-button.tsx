"use client"

import * as React from "react"
import { getDefaultClassNames, type DayButton, type Locale } from "react-day-picker"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 mb-0 in-[.rdp-outside]:font-normal in-[.rdp-outside]:text-ink-400 flex aspect-square size-(--cell-size) min-h-0 w-full min-w-(--cell-size) flex-col gap-1 rounded-(--cell-radius) border-0 p-0 text-sm leading-none font-bold shadow-none hover:bg-ink-100 group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-indigo-700 data-[range-end=true]:text-white data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-indigo-50 data-[range-middle=true]:text-indigo-700 data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-indigo-700 data-[range-start=true]:text-white data-[selected-single=true]:bg-indigo-700 data-[selected-single=true]:text-white dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className
      )}
      {...props}
    />
  )
}

export { CalendarDayButton }
