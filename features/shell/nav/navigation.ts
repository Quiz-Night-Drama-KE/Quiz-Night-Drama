import { CalendarIcon, LibraryIcon, MapPinIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The three sections, each label matching its URL: Nights (coming up, live and past, imports included),
 * Questions (the question bank) and Venues. Creating things (a new night, an import, a venue) lives in
 * the one global Create menu. A bottom tab bar on phones, top pill navigation from 860px.
 * The tabs never change: a running game shows as a status button in the header instead (LiveGameStatus).
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/nights", label: "Nights", icon: CalendarIcon },
  { href: "/questions", label: "Questions", icon: LibraryIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
