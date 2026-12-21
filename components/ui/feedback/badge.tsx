import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/** Chips: status labels and question types. Pair colour with text or an icon, never colour alone. */
const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-pill px-2.5 py-0.5 text-[0.8125rem] leading-tight font-bold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-4!",
  {
    variants: {
      variant: {
        default: "bg-ink-100 text-ink-900",
        outline: "border border-(--color-border-subtle) bg-white text-ink-900",
        success: "bg-success-bg text-success",
        warning: "bg-warning-bg text-warning",
        destructive: "bg-danger-bg text-danger",
        info: "bg-cyan-100 text-cyan-700",
        button: "bg-type-button-bg text-type-button-fg",
        checkbox: "bg-type-checkbox-bg text-type-checkbox-fg",
        reorder: "bg-type-reorder-bg text-type-reorder-fg",
        range: "bg-type-range-bg text-type-range-fg",
        typeanswer: "bg-type-typeanswer-bg text-type-typeanswer-fg",
        music: "bg-type-music-bg text-type-music-fg",
        "info-slide": "bg-type-info-bg text-type-info-fg",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

/** The design system calls these chips. */
const Chip = Badge

export { Badge, Chip, badgeVariants }
