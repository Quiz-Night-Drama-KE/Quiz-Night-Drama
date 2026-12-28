import type { Viewport } from "next";
import { SiteFooter } from "@/features/shell/SiteFooter";

/** Players' phones: "cover" lets the safe-area padding below clear the notch and home indicator. */
export const viewport: Viewport = { themeColor: "#faf7fe", viewportFit: "cover" };

/**
 * Player pages: no account, no app navigation, just the team and the game, sized for one hand on a
 * phone, with the site footer below. The background is white (joining and the lobby); PlayerScreen tints it for the later stages.
 */
export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="isolate flex min-h-dvh flex-col bg-white">
      <main className="mx-auto grid w-full flex-1 max-w-[480px] content-start gap-4 pt-[max(1.25rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">{children}</main>
      <SiteFooter opensInNewTab className="pb-[env(safe-area-inset-bottom)]" />
    </div>
  );
}
