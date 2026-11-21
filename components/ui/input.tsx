import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-(--control-height) w-full min-w-0 rounded-md border-[1.5px] border-(--color-border-control) bg-white px-3.5 text-base text-ink-900 transition-colors outline-none placeholder:text-ink-600 hover:border-ink-900 focus-visible:border-(--color-focus-ring) focus-visible:ring-3 focus-visible:ring-(--color-focus-ring)/25 disabled:cursor-not-allowed disabled:bg-ink-50 disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger file:mr-3 file:border-0 file:bg-transparent file:font-bold",
        className
      )}
      {...props}
    />
  )
}

export { Input }
