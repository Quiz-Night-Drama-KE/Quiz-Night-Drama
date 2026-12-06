import { Wordmark } from "@/components/brand/Wordmark";
import { SiteFooter } from "@/features/shell/SiteFooter";

/** Player pages: no account and no app navigation, just the game, sized for one hand on a phone. */
export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center border-b border-ink-200 bg-white px-4 py-2">
        <Wordmark />
      </header>
      <main className="mx-auto grid w-full flex-1 max-w-[480px] content-start gap-4 px-4 pt-5 pb-6">{children}</main>
      <SiteFooter className="px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] min-[860px]:pb-2" />
    </div>
  );
}
