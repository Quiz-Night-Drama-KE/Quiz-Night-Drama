import Link from "next/link";
import { cn } from "@/lib/utils";
import { WHATSAPP_GREEN, WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { SUPPORT_EMAIL, whatsAppSupportUrl } from "@/lib/site/contact";

const linkClass =
  "inline-flex min-h-11 items-center gap-1.5 rounded-sm font-semibold underline-offset-2 hover:text-ink-900 hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)";

/** Terms, Privacy, Cookies and support (email and WhatsApp) links, shown at the foot of the app, player and legal pages. */
export function SiteFooter({ className }: Readonly<{ className?: string }>) {
  return (
    <footer className={cn("border-t border-ink-200 bg-secondary py-2 text-sm text-ink-600", className)}>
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
        <Link href="/cookies" className={linkClass}>
          Cookie Policy
        </Link>
        <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>
          Email support
        </a>
        <a href={whatsAppSupportUrl()} target="_blank" rel="noopener noreferrer" className={linkClass}>
          <span style={{ color: WHATSAPP_GREEN }}>
            <WhatsAppLogo className="size-4" />
          </span>
          WhatsApp us
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </nav>
    </footer>
  );
}
