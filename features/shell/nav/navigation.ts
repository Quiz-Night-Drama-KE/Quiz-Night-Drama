import { CalendarIcon, LibraryIcon, MapPinIcon, UsersIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The four sections, each label matching its URL: Nights (coming up, live and past, imports included),
 * Questions (the question bank), Venues and Team (everyone sees it; only the owner manages it). Creating things (a new night, an import, a venue) lives in
 * the one global Create menu. A bottom tab bar on phones, top pill navigation from 860px.
 * The tabs never change: a running game shows as a status button in the header instead (LiveGameStatus).
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/nights", label: "Nights", icon: CalendarIcon },
  { href: "/questions", label: "Questions", icon: LibraryIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
  { href: "/users", label: "Team", icon: UsersIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
