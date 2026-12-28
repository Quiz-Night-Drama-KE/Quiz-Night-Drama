import Link from "next/link";
import { StackedLogo } from "@/components/brand/StackedLogo";
import { Wordmark } from "@/components/brand/Wordmark";
import { AuthCrowd } from "./AuthCrowd";
import { HomeLink } from "./HomeLink";

export function AuthShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative grid min-h-dvh grid-rows-[auto_1fr] bg-lilac-50 lg:grid-rows-1">
      <header className="flex justify-center px-5 pt-6 pb-2 [@media(max-height:700px)]:pt-3 lg:contents">
        <HomeLink />
        <Link href="/" aria-label="Quiz Night Drama, home" className="inline-flex min-h-11 items-center rounded-sm lg:absolute lg:top-6 lg:left-8">
          <StackedLogo tone="ink" className="text-[2.2rem] lg:hidden [@media(max-height:700px)]:text-[1.8rem]" />
          <Wordmark size="sm" tone="ink" className="hidden lg:inline-flex" />
        </Link>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] content-start justify-items-center px-3 pt-1 pb-8 min-[380px]:px-4 [@media(max-height:800px)]:pb-3 lg:content-center lg:py-6 lg:[@media(max-height:800px)]:py-4">
        <div className="w-full max-w-110">
          <AuthCrowd />
          <div className="relative grid gap-4 rounded-3xl border-[3px] border-ink-900 bg-white p-4 min-[380px]:p-6 shadow-[0_6px_0_var(--ink-900)] min-[480px]:p-8 [@media(max-height:800px)]:gap-3 [@media(max-height:800px)]:p-5">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
