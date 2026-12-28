"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { largestZoomThatFits } from "./largestZoomThatFits";

type FitToScreenProps = { contentKey: string; children: ReactNode };

export function FitToScreen({ contentKey, children }: Readonly<FitToScreenProps>) {
  const screenRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [isScrollable, setIsScrollable] = useState(false);

  useLayoutEffect(() => {
    if (screenRef.current) screenRef.current.scrollTop = 0;
  }, [contentKey]);

  useLayoutEffect(() => {
    const screen = screenRef.current;
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!screen || !frame || !content) return;

    const fit = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(screen);
      const room = screen.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
      const { zoom, fits } = largestZoomThatFits((candidate) => {
        content.style.zoom = String(candidate);
        return frame.offsetHeight <= room && frame.scrollWidth <= frame.clientWidth;
      });
      content.style.zoom = String(zoom);
      setIsScrollable(!fits);
      if (!fits) content.querySelector("[data-keep-in-view]")?.scrollIntoView({ block: "nearest" });
    };

    fit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fit);
    observer.observe(screen);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <main
      ref={screenRef}
      aria-live="polite"
      tabIndex={isScrollable ? 0 : undefined}
      className="grid min-h-0 w-full flex-1 grid-cols-[minmax(0,1fr)] [align-content:safe_center] overflow-x-hidden overflow-y-auto overscroll-y-contain px-[clamp(2rem,min(5vw,8vh),5rem)] py-[clamp(1rem,4vh,4rem)] focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-(--color-focus-ring)"
    >
      <div ref={frameRef} className="mx-auto w-full max-w-340">
        <div ref={contentRef}>{children}</div>
      </div>
    </main>
  );
}
