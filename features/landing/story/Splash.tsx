import { headers } from "next/headers";
import { DiamondMark } from "@/components/brand/DiamondMark";
import { LogoName } from "@/components/brand/LogoName";

/** Runs right after the splash is parsed, before it paints: hides it when it already played this session. */
const ONCE_PER_SESSION = `try{if(sessionStorage.getItem("landing-splash")){document.currentScript.previousElementSibling.hidden=true}else{sessionStorage.setItem("landing-splash","1")}}catch(e){}`;

/** This request's CSP nonce, which the proxy puts in the request's Content-Security-Policy header. */
async function cspNonce(): Promise<string | undefined> {
  const policy = (await headers()).get("content-security-policy") ?? "";
  return /'nonce-([^']+)'/.exec(policy)?.[1];
}

/**
 * The curtain before the hero. The diamond's panels pop in one by one, each flashing a pastel; the name rises in
 * beneath with "DRAMA" between its rules; then three curtains lift in quick succession (white, pink, lavender) to reveal the page (about 2s in all).
 * Once per browser session. Pure CSS, so it never waits on JavaScript and always gets out of the way; it lets taps
 * through from the start, and reduced motion skips it. Decorative.
 */
export async function Splash() {
  const nonce = await cspNonce();
  return (
    <>
      {/* The script below may hide it before React loads; that one attribute is expected to differ. */}
      <div aria-hidden suppressHydrationWarning className="landing-splash pointer-events-none fixed inset-0 z-[90]">
        <div className="landing-splash-curtain absolute inset-0 bg-indigo-100" style={{ animationDelay: "1.5s" }} />
        <div className="landing-splash-curtain absolute inset-0 bg-pink-200" style={{ animationDelay: "1.38s" }} />
        <div className="landing-splash-curtain absolute inset-0 grid place-content-center justify-items-center gap-6 bg-white" style={{ animationDelay: "1.26s" }}>
          <DiamondMark tone="current" className="landing-splash-diamond h-32 w-auto text-ink-900" panelClassName="landing-splash-panel" />
          <span className="grid justify-items-stretch gap-2">
            <span className="overflow-hidden pb-1">
              <LogoName tone="ink" className="landing-splash-name block h-12" />
            </span>
            <span className="landing-splash-drama flex w-full items-center gap-3 text-ink-900">
              <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
              <span className="font-wordmark text-[0.95rem] leading-none font-medium tracking-[0.06em]">DRAMA</span>
              <span className="landing-splash-rule h-px flex-1 bg-ink-900/40" />
            </span>
          </span>
        </div>
      </div>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: ONCE_PER_SESSION }} />
    </>
  );
}
