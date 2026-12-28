import { CalendarIcon, LibraryIcon, MapPinIcon, UsersIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/nights", label: "Nights", icon: CalendarIcon },
  { href: "/questions", label: "Questions", icon: LibraryIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
  { href: "/users", label: "Team", icon: UsersIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
