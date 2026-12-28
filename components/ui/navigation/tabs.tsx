"use client"

import * as React from "react"
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: Readonly<TabsPrimitive.Root.Props>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center overflow-x-auto overscroll-x-contain group-data-horizontal/tabs:contain-inline-size no-scrollbar text-ink-600 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "-m-1 w-[calc(100%+0.5rem)] gap-2 p-1",
        line: "w-full gap-1 border-b border-(--color-border-subtle)",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const EDGE_SPACE = 24

function revealTab(list: HTMLElement | null, tab: Element | null | undefined) {
  if (!list || !tab) return
  const listBox = list.getBoundingClientRect()
  const tabBox = tab.getBoundingClientRect()
  if (tabBox.right > listBox.right - EDGE_SPACE) list.scrollLeft += tabBox.right - listBox.right + EDGE_SPACE
  else if (tabBox.left < listBox.left + EDGE_SPACE) list.scrollLeft += tabBox.left - listBox.left - EDGE_SPACE
}

function TabsList({
  className,
  variant = "default",
  onClick,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  const listRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => revealTab(listRef.current, listRef.current?.querySelector('[aria-selected="true"]')), [])
  return (
    <TabsPrimitive.List
      ref={listRef}
      onClick={(event) => {
        onClick?.(event)
        revealTab(listRef.current, (event.target as Element).closest('[role="tab"]'))
      }}
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: Readonly<TabsPrimitive.Tab.Props>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 font-bold whitespace-nowrap text-ink-600 transition-colors duration-(--duration-fast) outline-none hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5",
        "group-data-[variant=default]/tabs-list:rounded-pill group-data-[variant=default]/tabs-list:border-2 group-data-[variant=default]/tabs-list:border-ink-200 group-data-[variant=default]/tabs-list:bg-white group-data-[variant=default]/tabs-list:px-4 max-[400px]:group-data-[variant=default]/tabs-list:px-2.5 max-[400px]:group-data-[variant=default]/tabs-list:text-[0.9375rem] group-data-[variant=default]/tabs-list:py-1.5 group-data-[variant=default]/tabs-list:text-ink-900 group-data-[variant=default]/tabs-list:hover:border-ink-900 group-data-[variant=default]/tabs-list:data-active:border-ink-900 group-data-[variant=default]/tabs-list:data-active:bg-ink-900 group-data-[variant=default]/tabs-list:data-active:text-white",
        "group-data-[variant=line]/tabs-list:-mb-px group-data-[variant=line]/tabs-list:border-b-3 group-data-[variant=line]/tabs-list:border-transparent group-data-[variant=line]/tabs-list:px-3.5 group-data-[variant=line]/tabs-list:py-2.5 group-data-[variant=line]/tabs-list:text-base group-data-[variant=line]/tabs-list:data-active:border-indigo-700 group-data-[variant=line]/tabs-list:data-active:text-indigo-700",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: Readonly<TabsPrimitive.Panel.Props>) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
