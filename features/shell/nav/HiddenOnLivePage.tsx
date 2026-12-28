"use client";

import { usePathname } from "next/navigation";
import { isLivePage } from "./LiveGameLinks";

export function HiddenOnLivePage({ children }: Readonly<{ children: React.ReactNode }>) {
  return isLivePage(usePathname() ?? "") ? null : children;
}
