import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { Notice } from "@/components/ui/notice";

/** Shared shell for the Privacy Policy and Terms of Service. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-secondary">
      <header className="border-b border-ink-200 px-5 py-4">
        <Link href="/" aria-label="Trivia Night home" className="inline-block">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto grid max-w-[72ch] gap-6 px-5 pt-8 pb-16">
        <div className="grid gap-2">
          <h1 className="font-display text-[clamp(2rem,5vw,2.8rem)] leading-tight font-extrabold">
            {title}
          </h1>
          <p className="text-ink-600">Last updated {updated}</p>
        </div>

        <div className="grid gap-4 leading-relaxed [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-6 [&_table]:w-full [&_td]:border-t [&_td]:border-ink-200 [&_td]:py-2 [&_td]:pr-4 [&_td]:align-top [&_th]:pb-2 [&_th]:pr-4 [&_th]:text-left">
          {children}
        </div>
      </main>
    </div>
  );
}
