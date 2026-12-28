"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";

const UNFINISHED_PATHS = ["/reset-password", "/welcome"];

export function HomeLink() {
  if (UNFINISHED_PATHS.includes(usePathname() ?? "")) return null;
  return (
    <Link
      href="/"
      className="absolute top-2 left-2 z-10 inline-flex min-h-11 items-center gap-1 rounded-sm pr-2 pl-1 font-bold text-ink-900 underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) lg:top-6 lg:right-8 lg:left-auto lg:px-1"
    >
      <ChevronLeftIcon aria-hidden className="size-4 lg:hidden" />
      Home
    </Link>
  );
}
