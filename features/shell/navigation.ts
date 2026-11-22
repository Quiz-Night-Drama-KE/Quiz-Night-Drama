import { CalendarIcon, LibraryIcon, MapPinIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The destinations in the order hosts use them: plan (and go live from) a night, the venues they reuse, then the library.
 * Searching and editing past questions lives in the night plan ("Pick from your questions"), not a page of its own.
 * A bottom tab bar on phones, top pill navigation from 860px. (URLs keep their original names.)
 * The tabs never change: a running game shows as a status button in the header instead (LiveGameStatus).
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/plan", label: "Quiz nights", icon: CalendarIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
  { href: "/past-quizzes", label: "Library", icon: LibraryIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
