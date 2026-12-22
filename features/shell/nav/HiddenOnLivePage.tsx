"use client";

import { usePathname } from "next/navigation";
import { isLivePage } from "./LiveGameLinks";

/** Steps aside on the host controls, so a host running a night sees the game, not Create, help or the tabs. */
export function HiddenOnLivePage({ children }: Readonly<{ children: React.ReactNode }>) {
  return isLivePage(usePathname() ?? "") ? null : children;
}
