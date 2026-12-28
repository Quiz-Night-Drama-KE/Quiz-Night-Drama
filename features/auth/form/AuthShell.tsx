import Link from "next/link";
import { StackedLogo } from "@/components/brand/StackedLogo";
import { TeamCards } from "@/components/brand/TeamCards";
import { AuthCrowd } from "./AuthCrowd";
import { AuthStage } from "./AuthStage";
import { HomeLink } from "./HomeLink";

/**
 * The frame round every sign-in page, on warm cream. Phones: the ink logo above the form. Wider screens: a night
 * stage beside the form, with the white logo, three teams that just joined and glowing quiz doodles, ending in a
 * scalloped edge. The form still fits without scrolling.
 * The form sits on a card with a crowd of team avatars peeking over it.
 */
export function AuthShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="relative grid min-h-dvh grid-rows-[auto_1fr] bg-cream-100 min-[860px]:grid-cols-[44%_1fr] min-[860px]:grid-rows-1">
      <header className="flex justify-center px-5 pt-6 pb-2 [@media(max-height:700px)]:pt-3 min-[860px]:sticky min-[860px]:top-0 min-[860px]:h-dvh min-[860px]:flex-col min-[860px]:items-center min-[860px]:justify-center min-[860px]:z-10 min-[860px]:isolate min-[860px]:gap-10 min-[860px]:bg-ink-900 min-[860px]:p-10">
        <div className="hidden min-[860px]:contents">
          <AuthStage />
        </div>
        <HomeLink />
        <Link href="/" aria-label="Quiz Night Drama, home" className="inline-flex rounded-sm">
          <StackedLogo tone="ink" className="text-[2.2rem] min-[860px]:hidden [@media(max-height:700px)]:text-[1.8rem]" />
          <StackedLogo tone="white" className="hidden min-[860px]:inline-grid min-[860px]:text-[min(3rem,3.6vw)]" />
        </Link>
        <TeamCards className="hidden [zoom:0.82] min-[860px]:flex [@media(max-height:760px)]:[zoom:0.6]" />
        <p className="hidden text-center font-display text-[1.35rem] font-bold text-white min-[860px]:block">
          Run quiz nights people talk about.
        </p>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] content-start justify-items-center px-3 pt-1 pb-8 min-[380px]:px-4 [@media(max-height:800px)]:pb-3 min-[860px]:content-center min-[860px]:py-8">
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
