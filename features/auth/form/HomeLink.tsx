"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";

/** Their email link has already signed the person in, so home would skip the password or account they came to set up. */
const UNFINISHED_PATHS = ["/reset-password", "/welcome"];

/** The visible way back to the landing page from the sign-in pages. */
export function HomeLink() {
  if (UNFINISHED_PATHS.includes(usePathname() ?? "")) return null;
  return (
    <Link
      href="/"
      className="absolute top-2 left-2 z-10 inline-flex min-h-11 items-center gap-1 rounded-sm pr-2 pl-1 font-bold text-ink-900 underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) min-[860px]:top-6 min-[860px]:left-6 min-[860px]:text-white min-[860px]:focus-visible:outline-pink-500"
    >
      <ChevronLeftIcon aria-hidden className="size-4" />
      Home
    </Link>
  );
}
