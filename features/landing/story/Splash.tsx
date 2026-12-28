import { headers } from "next/headers";
import { DiamondMark } from "@/components/brand/DiamondMark";
import { LogoName } from "@/components/brand/LogoName";
import { FullPageLoadOnly } from "./FullPageLoadOnly";

const STORAGE_KEY = "landing-splash";
const ONCE_PER_SESSION = `try{if(sessionStorage.getItem("${STORAGE_KEY}")){document.currentScript.previousElementSibling.hidden=true}else{sessionStorage.setItem("${STORAGE_KEY}","1")}}catch(e){}`;

async function cspNonce(): Promise<string | undefined> {
  const policy = (await headers()).get("content-security-policy") ?? "";
  return /'nonce-([^']+)'/.exec(policy)?.[1];
}

export async function Splash() {
  const nonce = await cspNonce();
  return (
    <FullPageLoadOnly storageKey={STORAGE_KEY}>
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
    </FullPageLoadOnly>
  );
}
