"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isCurrentSection, NAV_ITEMS, type NavItem } from "./navigation";

type NavLinksProps = Readonly<{ pathname: string }>;

/** Top pill navigation, shown from 860px. */
export function TopNav() {
  return <TopNavLinks pathname={usePathname()} />;
}

/** pathname is "" while the URL isn't known yet: the links render with none marked current. */
export function TopNavLinks({ pathname }: NavLinksProps) {
  return (
    <nav aria-label="Main" className="hidden gap-0.5 rounded-pill bg-ink-100 p-1 min-[860px]:flex">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isCurrent = isCurrentSection(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "flex min-h-9 items-center gap-1.5 rounded-pill px-4 py-1.5 font-bold text-ink-600 transition-colors hover:bg-ink-200/70 hover:text-ink-900 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
              // The current tab is a raised white pill, so Create stays the header's only solid button.
              isCurrent && "bg-white text-indigo-700 shadow-sm hover:bg-white hover:text-indigo-700",
            )}
          >
            <Icon aria-hidden className="size-4.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones. */
export function TabBar() {
  return <TabBarLinks pathname={usePathname()} />;
}

/** A gap in the middle of the tab bar, where the round Create button sits. */
const CREATE_SLOT = "create";

/** The tabs split around the middle slot: two before it, the rest after. */
function withCreateSlot(items: NavItem[]): (NavItem | typeof CREATE_SLOT)[] {
  return [...items.slice(0, 2), CREATE_SLOT, ...items.slice(2)];
}

export function TabBarLinks({ pathname }: NavLinksProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col gap-1 border-t border-ink-200 bg-white px-2 pt-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] min-[860px]:hidden"
    >
      {withCreateSlot(NAV_ITEMS).map((item) => {
        if (item === CREATE_SLOT) return <span key={CREATE_SLOT} aria-hidden />;
        const { href, label, icon: Icon } = item;
        const isCurrent = isCurrentSection(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "relative grid min-h-[54px] content-center justify-items-center gap-1.5 rounded-md text-[0.8125rem] leading-tight font-bold text-ink-600 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
              isCurrent && "text-indigo-700",
            )}
          >
            <Icon
              aria-hidden
              className={cn("h-8 w-13 rounded-pill px-0 py-1.5 transition-colors", isCurrent && "bg-indigo-100")}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
