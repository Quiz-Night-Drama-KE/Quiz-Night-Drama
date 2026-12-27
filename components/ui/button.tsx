import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * Chunky pill buttons: a 3px ink outline and a solid drop in a lighter tone of
 * the fill (--btn-drop). Pressing moves the button down onto its drop.
 * default: the one main action of a view. accent: Go live / Start the night / Generate with AI only.
 * outline: every other labelled action (Cancel, Back, Edit...). ghost: icon-only and dense row toolbars; ghost-destructive is its red form, for ending or removing.
 * link: an action inside a sentence or single helper line. destructive opens a delete/archive/end
 * confirmation; destructive-solid is only the confirm button inside it.
 */
const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-pill font-bold whitespace-nowrap select-none outline-none",
    "border-(length:--outline-width) border-ink-900 shadow-[0_var(--lift)_0_var(--btn-drop)] mb-(--lift)",
    "transition-[background-color,box-shadow,translate] duration-(--duration-fast) ease-standard",
    "active:not-disabled:translate-y-[calc(var(--lift)-1px)] active:not-disabled:shadow-[0_1px_0_var(--btn-drop)]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
    "disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-danger",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  ],
  {
    variants: {
      variant: {
        default:
          "[--btn-drop:var(--shadow-indigo)] bg-(--color-action-primary-bg) text-(--color-action-primary-fg) hover:bg-(--color-action-primary-bg-hover)",
        accent:
          "[--btn-drop:var(--shadow-magenta)] bg-(--color-action-accent-bg) text-(--color-action-accent-fg) hover:bg-(--color-action-accent-bg-hover)",
        outline: "[--btn-drop:var(--shadow-neutral)] bg-white text-ink-900 hover:bg-ink-50",
        destructive: "[--btn-drop:var(--shadow-red)] bg-white text-danger hover:bg-danger-bg",
        "destructive-solid": "[--btn-drop:var(--shadow-red)] bg-danger text-white hover:brightness-90",
        ghost:
          "mb-0 border-transparent shadow-none active:not-disabled:translate-y-0 active:not-disabled:shadow-none bg-transparent text-ink-900 hover:bg-ink-100",
        "ghost-destructive":
          "mb-0 border-transparent shadow-none active:not-disabled:translate-y-0 active:not-disabled:shadow-none bg-transparent text-danger hover:bg-danger-bg",
        link: "mb-0 h-auto pointer-coarse:min-h-11 border-0 p-0 shadow-none active:not-disabled:translate-y-0 active:not-disabled:shadow-none text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2 hover:decoration-(--color-link)",
      },
      size: {
        default: "min-h-11 px-4 py-2 text-base",
        sm: "min-h-10 pointer-coarse:min-h-11 gap-1 border-[2.5px] px-3 py-1 text-sm [--lift:var(--lift-sm)] [&_svg:not([class*='size-'])]:size-4",
        lg: "h-(--control-height) w-full px-5 text-[1.05rem]",
        icon: "size-11",
        "icon-sm": "size-10 pointer-coarse:size-11 [--lift:var(--lift-sm)] [&_svg:not([class*='size-'])]:size-4",
      },
    },
    compoundVariants: [
      { variant: "link", size: ["default", "sm", "lg"], className: "min-h-0 border-0 px-0 py-0 shadow-none" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
