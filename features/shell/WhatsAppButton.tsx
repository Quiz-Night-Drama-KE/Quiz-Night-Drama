import { WHATSAPP_GREEN, WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { cn } from "@/lib/utils";
import { whatsAppSupportUrl } from "@/lib/site/contact";

/**
 * The floating "chat with us on WhatsApp" button, bottom right.
 * On phones in the host app it sits above the tab bar, and above the page's own floating
 * button when there is one (the layout's `group` sees it via data-slot="primary-fab").
 */
export function WhatsAppButton({ className }: Readonly<{ className?: string }>) {
  return (
    <a
      href={whatsAppSupportUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with support on WhatsApp"
      title="Chat with support on WhatsApp"
      style={{ backgroundColor: WHATSAPP_GREEN }}
      className={cn(
        "fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-25 grid size-14 place-items-center rounded-full text-white shadow-raised transition-transform hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink-900 min-[860px]:right-6 min-[860px]:bottom-6",
        className,
      )}
    >
      <WhatsAppLogo className="size-7" />
    </a>
  );
}
