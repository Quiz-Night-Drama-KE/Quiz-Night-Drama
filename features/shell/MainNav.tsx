"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isCurrentSection, LIVE_NOW_ITEM, navItems } from "./navigation";


type NavLinksProps = Readonly<{ pathname: string; isLive?: boolean }>;

/**
 * A pulsing dot and hidden text, so a running game shows in the nav from every page. On the selected
 * (indigo) tab the dot turns pink, since magenta all but disappears against indigo.
 */
function LiveMarker({ isOnDark = false }: Readonly<{ isOnDark?: boolean }>) {
  return (
    <>
      <span aria-hidden data-slot="live-dot" className={cn("size-2 shrink-0 rounded-full motion-safe:animate-pulse", isOnDark ? "bg-pink-500" : "bg-magenta-700")} />
      <span className="sr-only"> (game running)</span>
    </>
  );
}

/** Top pill navigation, shown from 860px. */
export function TopNav({ isLive = false }: Readonly<{ isLive?: boolean }>) {
  return <TopNavLinks pathname={usePathname()} isLive={isLive} />;
}

/** pathname is "" while the URL isn't known yet: the links render with none marked current. */
export function TopNavLinks({ pathname, isLive = false }: NavLinksProps) {
  return (
    <nav aria-label="Main" className="hidden gap-0.5 rounded-pill bg-ink-100 p-1 min-[860px]:flex">
      {navItems(isLive).map(({ href, label, icon: Icon }) => {
        const isCurrent = isCurrentSection(pathname, href);
        const showsLive = href === LIVE_NOW_ITEM.href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex min-h-9 items-center gap-1.5 rounded-pill px-4 py-1.5 font-bold text-ink-600 transition-colors hover:text-ink-900",
              isCurrent && "bg-indigo-700 text-white hover:text-white",
            )}
          >
            <Icon aria-hidden className="size-4.5" />
            {label}
            {showsLive && <LiveMarker isOnDark={isCurrent} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones. */
export function TabBar({ isLive = false }: Readonly<{ isLive?: boolean }>) {
  return <TabBarLinks pathname={usePathname()} isLive={isLive} />;
}

export function TabBarLinks({ pathname, isLive = false }: NavLinksProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col gap-1 border-t border-ink-200 bg-white px-2 pt-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] min-[860px]:hidden"
    >
      {navItems(isLive).map(({ href, label, icon: Icon }) => {
        const isCurrent = isCurrentSection(pathname, href);
        const showsLive = href === LIVE_NOW_ITEM.href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "relative grid min-h-[54px] content-center justify-items-center gap-1 rounded-md text-[0.78rem] leading-tight font-bold text-ink-600",
              isCurrent && "text-indigo-700",
            )}
          >
            <Icon
              aria-hidden
              className={cn("h-8 w-13 rounded-pill px-0 py-1.5 transition-colors", isCurrent && "bg-indigo-100")}
            />
            {label}
            {showsLive && (
              <span className="absolute top-1 right-[calc(50%-1.75rem)] flex">
                <LiveMarker />
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
