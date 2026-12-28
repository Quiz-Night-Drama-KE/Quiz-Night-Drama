import type { Viewport } from "next";
import { SiteFooter } from "@/features/shell/SiteFooter";

export const viewport: Viewport = { themeColor: "#faf7fe", viewportFit: "cover" };

export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="isolate flex min-h-dvh flex-col bg-white">
      <main className="mx-auto grid w-full flex-1 max-w-[480px] content-start gap-4 pt-[max(1.25rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">{children}</main>
      <SiteFooter opensInNewTab className="pb-[env(safe-area-inset-bottom)]" />
    </div>
  );
}
