import Link from "next/link";
import { WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { MailIcon } from "@/components/icons";
import { Wordmark } from "@/components/brand/Wordmark";
import { buttonVariants } from "@/components/ui/button";
import { SiteFooter } from "@/features/shell/SiteFooter";
import { WhatsAppButton } from "@/features/shell/WhatsAppButton";
import { PRODUCT_NAME, SUPPORT_EMAIL, whatsAppSupportUrl } from "@/lib/site/contact";
import { cn } from "@/lib/utils";
import { BackToTopButton } from "./BackToTopButton";
import { LegalContents } from "./LegalContents";

const ARTICLE_ID = "legal-document";

const DOCUMENTS = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/cookies", label: "Cookie Policy" },
] as const;

/** Typography for the document body, so the pages themselves stay plain h2/p/ul/table markup. */
const prose = cn(
  "grid gap-4 leading-relaxed text-ink-700 [counter-reset:section]",
  // Numbered section headings with a rule above each one.
  "[&_h2]:mt-6 [&_h2]:scroll-mt-6 [&_h2]:border-t [&_h2]:border-ink-100 [&_h2]:pt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-ink-900",
  "[&_h2]:[counter-increment:section] [&_h2]:before:mr-2 [&_h2]:before:text-indigo-700 [&_h2]:before:content-[counter(section)'.']",
  "[&>h2:first-of-type]:mt-2",
  // Lists and links.
  "[&_ul]:grid [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul]:list-disc [&_li]:pl-1 [&_li]:marker:text-indigo-700",
  "[&_a]:font-bold [&_a]:text-link [&_a]:underline [&_a]:decoration-indigo-200 [&_a]:underline-offset-3 hover:[&_a]:decoration-2",
  // Full-width tables with rounded corners (separate borders, so the corners can round).
  "[&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-0 [&_table]:overflow-hidden [&_table]:rounded-md [&_table]:border [&_table]:border-ink-200 [&_table]:text-sm",
  "[&_th]:bg-ink-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-bold [&_th]:whitespace-nowrap [&_th]:text-ink-900",
  "[&_td]:border-t [&_td]:border-ink-200 [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top",
);

/** Shared shell for the Terms of Service, Privacy Policy and Cookie Policy. */
export function LegalPage({
  title,
  updated,
  children,
}: Readonly<{
  title: string;
  updated: string;
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col bg-secondary">
      <header className="border-b border-ink-200 bg-white px-5 py-4">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4">
          <Link href="/" aria-label={`${PRODUCT_NAME} home`} className="inline-block">
            <Wordmark />
          </Link>
          <nav aria-label="Legal documents" className="flex gap-1 rounded-pill bg-ink-100 p-1 text-sm max-[700px]:hidden">
            {DOCUMENTS.map((document) => (
              <Link
                key={document.href}
                href={document.href}
                aria-current={document.label === title ? "page" : undefined}
                className={cn(
                  "rounded-pill px-3 py-1.5 font-bold text-ink-600 hover:text-ink-900",
                  document.label === title && "bg-white text-ink-900 shadow-sm",
                )}
              >
                {document.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="border-b border-ink-200 bg-white px-5 pt-10 pb-8">
        <div className="mx-auto grid max-w-[1100px] gap-3">
          <h1 tabIndex={-1} className="font-display text-[clamp(2rem,5vw,3rem)] leading-tight font-extrabold outline-none">{title}</h1>
          <p className="justify-self-start rounded-pill bg-ink-100 px-3 py-1 text-sm font-semibold text-ink-700">Last updated {updated}</p>
        </div>
      </div>

      <main className="mx-auto grid w-full max-w-[1100px] flex-1 content-start gap-6 px-5 pt-8 pb-16 min-[1024px]:grid-cols-[220px_minmax(0,1fr)] min-[1024px]:gap-12">
        <aside className="min-[1024px]:row-span-2">
          <LegalContents articleId={ARTICLE_ID} />
        </aside>

        <article id={ARTICLE_ID} className={cn(prose, "max-w-[72ch] rounded-lg border border-ink-200 bg-white px-5 py-6 shadow-raised min-[640px]:px-9 min-[640px]:py-8")}>
          {children}
        </article>

        <section aria-labelledby="legal-contact" className="grid max-w-[72ch] gap-3 rounded-lg border border-ink-200 bg-white px-5 py-5 min-[640px]:px-9">
          <h2 id="legal-contact" className="font-display text-lg font-extrabold">
            Questions about this policy?
          </h2>
          <p className="text-ink-600">We’re happy to explain anything here in plain terms.</p>
          <div className="flex flex-wrap gap-2">
            <a href={`mailto:${SUPPORT_EMAIL}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <MailIcon aria-hidden /> Email us
            </a>
            <a href={whatsAppSupportUrl()} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <WhatsAppLogo className="size-4 text-[#008069]" /> WhatsApp
            </a>
          </div>
        </section>
      </main>
      <SiteFooter className="pb-[calc(7rem+env(safe-area-inset-bottom))] min-[860px]:pb-0" contentClassName="max-w-[1100px] min-[860px]:pr-24 min-[1300px]:px-0" />
      <BackToTopButton />
      <WhatsAppButton />
    </div>
  );
}
