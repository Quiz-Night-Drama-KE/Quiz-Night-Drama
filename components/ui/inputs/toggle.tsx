"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * Pressable on/off controls. "tile" is a selectable card (question types);
 * "option" is a chunky answer button for team phones; "default" is a plain toggle.
 */
const toggleVariants = cva(
  "group/toggle inline-flex cursor-pointer items-center gap-2 font-bold whitespace-nowrap transition-colors duration-(--duration-fast) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "justify-center rounded-pill bg-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-900 data-pressed:bg-indigo-700 data-pressed:text-white",
        tile: "justify-start rounded-md border-[1.5px] border-ink-200 bg-white text-left text-ink-900 hover:border-(--color-border-control) data-pressed:border-indigo-700 data-pressed:shadow-[inset_0_0_0_1px_var(--indigo-700)]",
        option:
          "w-full justify-start rounded-pill border-(length:--outline-width) border-ink-900 bg-white text-left font-display text-lg font-extrabold text-ink-900 shadow-[0_var(--lift)_0_var(--ink-900)] mb-(--lift) whitespace-normal active:translate-y-[calc(var(--lift)-1px)] active:shadow-[0_1px_0_var(--ink-900)] data-pressed:translate-y-[calc(var(--lift)-2px)] data-pressed:shadow-[0_2px_0_var(--ink-900)] data-pressed:bg-type-button-bg data-pressed:text-type-button-fg",
      },
      size: {
        default: "min-h-11 px-3.5 py-2 text-[0.95rem]",
        sm: "min-h-9 px-3 py-1.5 text-sm",
        lg: "min-h-12 px-4 py-2.5 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
