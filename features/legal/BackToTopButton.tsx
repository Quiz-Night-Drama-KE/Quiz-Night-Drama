"use client";

import { useEffect, useState } from "react";
import { ArrowUpIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/** How far down the page before the button appears. */
const SHOW_AFTER_PX = 600;

/**
 * A floating "back to top" button for long pages, sitting just above the WhatsApp button.
 * It appears once you've scrolled down, and scrolls smoothly unless you prefer reduced motion.
 */
export function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const update = () => setIsVisible(window.scrollY > SHOW_AFTER_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    // Keyboard and screen reader users land at the top too, not just the viewport.
    document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Back to top"
      title="Back to top"
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      className={cn(
        // Above the WhatsApp button: its bottom offset + its 3.5rem size + a 0.75rem gap.
        "fixed right-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-25 grid size-12 place-items-center rounded-full border border-ink-200 bg-white text-ink-900 shadow-raised transition-all duration-200 min-[860px]:right-7 min-[860px]:bottom-[5.75rem]",
        "hover:-translate-y-0.5 hover:bg-ink-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
        isVisible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0",
      )}
    >
      <ArrowUpIcon aria-hidden className="size-5" />
    </button>
  );
}
