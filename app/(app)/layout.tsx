import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { InvitationsBanner } from "@/features/organizations/InvitationsBanner";
import { CurrentAccount } from "@/features/shell/CurrentAccount";
import { TabBar, TabBarLinks, TopNav, TopNavLinks } from "@/features/shell/MainNav";

/** The signed-in app. The proxy sends signed-out visitors to /login before they get here. */
export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-ink-200 bg-white px-4 py-2 min-[860px]:gap-4 min-[860px]:px-5 min-[860px]:py-2.5">
        <Link href="/library" aria-label="Quiz Night Drama, home" className="inline-flex min-h-11 items-center rounded-sm">
          <Wordmark />
        </Link>
        {/* Reading the URL needs a Suspense boundary on dynamic routes; the fallback is the same links. */}
        <Suspense fallback={<TopNavLinks pathname="" />}>
          <TopNav />
        </Suspense>
        <span className="flex-1" />
        <Suspense fallback={<span className="size-9 rounded-full bg-ink-100" />}>
          <CurrentAccount />
        </Suspense>
      </header>
      <main className="mx-auto w-full max-w-[1280px] px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] min-[860px]:px-6 min-[860px]:pt-7 min-[860px]:pb-16">
        <Suspense fallback={null}>
          <InvitationsBanner />
        </Suspense>
        {children}
      </main>
      <Suspense fallback={<TabBarLinks pathname="" />}>
        <TabBar />
      </Suspense>
    </>
  );
}
