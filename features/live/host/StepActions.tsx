import { cn } from "@/lib/utils";

/**
 * A step's main action. On phones it stays pinned to the bottom (the tab bar steps aside on the live page), so the host never scrolls past a
 * long list to find it mid-quiz; on laptops it closes the step's card, on the right, after what the host reads first.
 */
export function StepActions({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        "max-[859px]:sticky max-[859px]:bottom-0 max-[859px]:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-[859px]:z-10 max-[859px]:-mx-4 max-[859px]:-mb-4 max-[859px]:border-t max-[859px]:border-ink-200 max-[859px]:bg-white/95 max-[859px]:px-4 max-[859px]:pt-3 max-[859px]:backdrop-blur-sm",
        "min-[860px]:mt-1 min-[860px]:justify-end min-[860px]:border-t min-[860px]:border-ink-100 min-[860px]:pt-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
