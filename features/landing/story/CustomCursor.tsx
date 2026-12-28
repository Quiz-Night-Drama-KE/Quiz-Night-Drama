"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const hasTouchScreen = window.matchMedia("(any-pointer: coarse)").matches;
    if (!query.matches || hasTouchScreen || !dotRef.current) return;
    const dot = dotRef.current;
    const moveX = gsap.quickTo(dot, "x", { duration: 0.4, ease: "power3" });
    const moveY = gsap.quickTo(dot, "y", { duration: 0.4, ease: "power3" });
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (!dot.style.display) {
        gsap.set(dot, { x: event.clientX, y: event.clientY });
        setIsOn(true);
      }
      moveX(event.clientX);
      moveY(event.clientY);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div
      ref={dotRef}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[100] hidden mix-blend-difference"
      style={isOn ? { display: "block" } : undefined}
    >
      <div className="size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
    </div>
  );
}
