import { Wordmark } from "@/components/brand/Wordmark";
import type { Viewport } from "next";
import { SiteFooter } from "@/features/shell/SiteFooter";

/** Players' phones: "cover" lets the safe-area padding below clear the notch and home indicator. */
export const viewport: Viewport = { themeColor: "#1f20aa", viewportFit: "cover" };

/** Player pages: no account and no app navigation, just the game, sized for one hand on a phone. */
export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center border-b border-ink-200 bg-white py-2 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
        <Wordmark />
      </header>
      <main className="mx-auto grid w-full flex-1 max-w-[480px] content-start gap-4 pt-5 pr-[max(1rem,env(safe-area-inset-right))] pb-6 pl-[max(1rem,env(safe-area-inset-left))]">{children}</main>
      <SiteFooter className="pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]" />
    </div>
  );
}
