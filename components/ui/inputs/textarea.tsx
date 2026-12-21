import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-16 w-full min-w-0 resize-y rounded-md border-[1.5px] border-(--color-border-control) bg-white px-3.5 py-2.5 text-base text-ink-900 transition-colors outline-none placeholder:text-ink-600 hover:border-ink-900 focus-visible:border-(--color-focus-ring) focus-visible:ring-3 focus-visible:ring-(--color-focus-ring)/25 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
