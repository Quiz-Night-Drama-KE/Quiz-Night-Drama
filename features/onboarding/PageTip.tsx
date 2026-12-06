"use client";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/utils";
import { dismiss, useIsDismissed } from "./dismissals";

type PageTipProps = {
  /** Unique per tip, so closing one never hides another. */
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
};

/** A one-time tip where the feature it explains lives. "Got it" closes it for good in this browser. */
export function PageTip({ id, title, children, className }: Readonly<PageTipProps>) {
  const key = `qnd:tip:${id}`;
  const isDismissed = useIsDismissed(key);
  if (isDismissed) return null;
  return (
    <Notice
      title={title}
      className={cn("mb-4", className)}
      action={
        <Button variant="ghost" size="sm" className="-ms-3" onClick={() => dismiss(key)}>
          Got it
        </Button>
      }
    >
      {children}
    </Notice>
  );
}
