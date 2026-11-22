import { CalendarIcon, LibraryIcon, MapPinIcon, PlayIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The destinations in the order hosts use them: plan (and go live from) a night, the venues they reuse, then the library.
 * Searching and editing past questions lives in the night plan ("Pick from your questions"), not a page of its own.
 * A bottom tab bar on phones, top pill navigation from 860px. (URLs keep their original names.)
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/plan", label: "Quiz nights", icon: CalendarIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
  { href: "/past-quizzes", label: "Library", icon: LibraryIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Shown in the navigation only while a game is running: straight back to the host controls. */
export const LIVE_NOW_ITEM: NavItem = { href: "/live/game", label: "Live now", icon: PlayIcon };

/** The navigation for this moment: the usual destinations, plus Live now after Plan while a game runs. */
export function navItems(isLive: boolean): NavItem[] {
  return isLive ? [NAV_ITEMS[0], LIVE_NOW_ITEM, ...NAV_ITEMS.slice(1)] : NAV_ITEMS;
}
