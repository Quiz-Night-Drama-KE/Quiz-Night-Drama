import Link from "next/link";
import { cn } from "@/lib/utils";
import { SUPPORT_EMAIL, whatsAppSupportUrl } from "@/lib/site/contact";

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm font-semibold underline-offset-2 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white";

/** Terms, Privacy and support (email and WhatsApp) links, shown at the foot of the app, player and legal pages. */
export function SiteFooter({ className }: Readonly<{ className?: string }>) {
  return (
    <footer className={cn("bg-ink-900 py-2 text-sm text-ink-100", className)}>
      <nav
        aria-label="Legal and support"
        className="flex flex-wrap items-center justify-center gap-x-5"
      >
        <Link href="/terms" className={linkClass}>
          Terms of Service
        </Link>
        <Link href="/privacy" className={linkClass}>
          Privacy Policy
        </Link>
        <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>
          Email support
        </a>
        <a href={whatsAppSupportUrl()} target="_blank" rel="noopener noreferrer" className={linkClass}>
          WhatsApp
        </a>
      </nav>
    </footer>
  );
}
