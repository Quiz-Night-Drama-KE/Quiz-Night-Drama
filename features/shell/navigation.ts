import { CalendarIcon, LibraryIcon, PlayIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/**
 * The three destinations in the order hosts use them: plan a night, run it, then look back.
 * A bottom tab bar on phones, top pill navigation from 860px. (URLs keep their original names.)
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/library", label: "Plan", icon: CalendarIcon },
  { href: "/live", label: "Go live", icon: PlayIcon },
  { href: "/quizzes", label: "Past quizzes", icon: LibraryIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
