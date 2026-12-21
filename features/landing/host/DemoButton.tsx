import type { ReactNode } from "react";
import { WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { buttonVariants } from "@/components/ui/button";
import { whatsAppDemoUrl } from "@/lib/site/contact";
import { cn } from "@/lib/utils";

/** Book a demo: opens WhatsApp in a new tab with the request already typed. */
export function DemoButton({
  id,
  className,
  children = "Book a demo",
}: Readonly<{ id?: string; className?: string; children?: ReactNode }>) {
  return (
    <a
      id={id}
      href={whatsAppDemoUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "accent" }),
        "w-auto gap-2 px-6 text-[1.05rem]",
        className,
      )}
    >
      <WhatsAppLogo className="size-5" />
      {children}
      <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
