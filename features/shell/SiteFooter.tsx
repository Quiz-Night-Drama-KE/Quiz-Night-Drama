import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { PRODUCT_NAME, whatsAppSupportUrl } from "@/lib/site/contact";
import { cn } from "@/lib/utils";

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-500";

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/cookies", label: "Cookie Policy" },
] as const;

type SiteFooterProps = Readonly<{
  className?: string;
  /** The row inside the full-width ink band, to line it up with the page's own content. */
  contentClassName?: string;
  /** Players mid-game: a stray tap opens a new tab, so the question and a half-typed answer stay put. */
  opensInNewTab?: boolean;
}>;

/** The ink footer on the landing, host, player and legal pages: logo, legal links and WhatsApp help. */
export function SiteFooter({ className, contentClassName, opensInNewTab = false }: SiteFooterProps) {
  const newTab = { target: "_blank", rel: "noopener noreferrer" };
  const newTabHint = <span className="sr-only"> (opens in a new tab)</span>;
  return (
    <footer data-site-footer className={cn("bg-ink-900 text-ink-100", className)}>
      <div className={cn("mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-6 px-5 py-10 min-[860px]:px-10", contentClassName)}>
        <Wordmark size="sm" tone="white" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
          {LEGAL_LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className={linkClass} {...(opensInNewTab && newTab)}>
              {label}
              {opensInNewTab && newTabHint}
            </Link>
          ))}
          <a href={whatsAppSupportUrl()} className={linkClass} {...newTab}>
            Help on WhatsApp
            {newTabHint}
          </a>
        </nav>
        <p className="w-full text-sm text-ink-400">
          © {new Date().getFullYear()} {PRODUCT_NAME}
        </p>
      </div>
    </footer>
  );
}
