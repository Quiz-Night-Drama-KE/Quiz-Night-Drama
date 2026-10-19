import { Wordmark } from "@/components/brand/Wordmark";

/** Player pages: no account and no app navigation, just the game, sized for one hand on a phone. */
export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <header className="sticky top-0 z-10 flex items-center border-b border-ink-200 bg-white px-4 py-2">
        <Wordmark />
      </header>
      <main className="mx-auto grid w-full max-w-[480px] content-start gap-4 px-4 pt-5 pb-12">{children}</main>
    </>
  );
}
