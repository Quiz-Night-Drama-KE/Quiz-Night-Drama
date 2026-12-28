"use client"

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "@/lib/utils"

// fact: Browsers send no hover or focus to a disabled button, so the trigger is a wrapper span.
function Tooltip({ content, children, className }: Readonly<{ content: React.ReactNode; children: React.ReactNode; className?: string }>) {
  return (
    <TooltipPrimitive.Provider delay={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger render={<span className={cn("inline-flex", className)} />}>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Positioner sideOffset={8} className="isolate z-50">
            <TooltipPrimitive.Popup className="max-w-64 rounded-md bg-ink-900 px-3 py-2 text-sm text-white shadow-overlay data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0">
              {content}
            </TooltipPrimitive.Popup>
          </TooltipPrimitive.Positioner>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  )
}

export { Tooltip }
