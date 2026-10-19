import { HouseIcon, LibraryIcon, PlayIcon, type AppIcon } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: AppIcon };

/** The three destinations: a bottom tab bar on phones, top pill navigation from 860px. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/quizzes", label: "Quizzes", icon: HouseIcon },
  { href: "/library", label: "Library", icon: LibraryIcon },
  { href: "/live", label: "Go live", icon: PlayIcon },
];

export function isCurrentSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
