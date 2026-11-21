import { CalendarIcon, ListChecksIcon, LibraryIcon, MapPinIcon, PlayIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The destinations in the order hosts use them: plan a night, run it, the two lists they build up and reuse
 * (questions and venues), then look back. Five is the most a phone tab bar holds.
 * A bottom tab bar on phones, top pill navigation from 860px. (URLs keep their original names.)
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/plan", label: "Plan", icon: CalendarIcon },
  { href: "/live", label: "Go live", icon: PlayIcon },
  { href: "/questions", label: "Questions", icon: ListChecksIcon },
  { href: "/venues", label: "Venues", icon: MapPinIcon },
  { href: "/past-quizzes", label: "Past quizzes", icon: LibraryIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
