import Link from "next/link";
import { Suspense } from "react";
import { DiamondMark } from "@/components/brand/DiamondMark";
import { UnsavedChangesProvider } from "@/components/ui/unsaved-changes";
import { PendingInvitationsPrompt } from "@/features/organizations/PendingInvitationsPrompt";
import { CurrentCreateMenu } from "@/features/shell/menus/CurrentCreateMenu";
import { CurrentAccount } from "@/features/shell/menus/CurrentAccount";
import { SiteFooter } from "@/features/shell/SiteFooter";
import { CurrentHelpButton } from "@/features/onboarding/CurrentHelpButton";
import { CurrentWelcomeTour } from "@/features/onboarding/CurrentWelcomeTour";
import { CurrentOrganization } from "@/features/shell/nav/CurrentOrganization";
import { LiveGameStatus } from "@/features/shell/nav/LiveGameStatus";
import { HiddenOnLivePage } from "@/features/shell/nav/HiddenOnLivePage";
import { TabBar, TabBarLinks, TopNav, TopNavLinks } from "@/features/shell/nav/MainNav";

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <UnsavedChangesProvider>
    <div className="group flex min-h-dvh flex-col bg-lilac-50 [--page-gutter:max(2rem,calc((100%-var(--page-width))/2+2rem))] [--page-width:1120px]">
      <a href="#main" className="sr-only z-50 rounded-md bg-white px-4 py-2 font-bold text-indigo-700 shadow-raised focus:not-sr-only focus:fixed focus:top-2 focus:left-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-ink-200 bg-white px-4 py-2 min-[860px]:grid min-[860px]:grid-cols-[1fr_auto_1fr] min-[860px]:gap-4 min-[860px]:px-(--page-gutter) min-[860px]:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3 justify-self-start">
          <Link href="/nights" aria-label="Quiz Night Drama, Nights" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            <DiamondMark className="h-11 w-auto" />
          </Link>
          <Suspense fallback={null}>
            <CurrentOrganization />
          </Suspense>
        </div>
        <Suspense fallback={<TopNavLinks pathname="" />}>
          <TopNav />
        </Suspense>
        <div className="ml-auto flex shrink-0 items-center gap-3 justify-self-end min-[860px]:col-start-3 min-[860px]:ml-0 min-[860px]:gap-4">
          <Suspense fallback={null}>
            <LiveGameStatus layout="header" />
          </Suspense>
          <Suspense fallback={<span className="size-9 rounded-full bg-ink-100" />}>
            <CurrentAccount />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <LiveGameStatus layout="strip" />
        </Suspense>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-(--page-width) flex-1 px-4 pt-6 pb-12 outline-none min-[860px]:px-8 min-[860px]:pt-7">
        <Suspense fallback={null}>
          <PendingInvitationsPrompt />
        </Suspense>
        {children}
      </main>
      <SiteFooter
        className="pb-[calc(4rem+env(safe-area-inset-bottom))] min-[860px]:pb-0"
        contentClassName="max-w-(--page-width) px-4 min-[860px]:px-8"
      />
      <HiddenOnLivePage>
        <Suspense fallback={null}>
          <CurrentHelpButton className="bottom-[calc(5.4rem+env(safe-area-inset-bottom))] min-[860px]:bottom-6" />
        </Suspense>
      </HiddenOnLivePage>
      <Suspense fallback={null}>
        <CurrentWelcomeTour />
      </Suspense>
      <HiddenOnLivePage>
        <Suspense fallback={null}>
          <CurrentCreateMenu variant="fab" />
        </Suspense>
        <Suspense fallback={<TabBarLinks pathname="" />}>
          <TabBar />
        </Suspense>
      </HiddenOnLivePage>
    </div>
    </UnsavedChangesProvider>
  );
}
