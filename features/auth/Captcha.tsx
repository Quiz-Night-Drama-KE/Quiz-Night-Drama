"use client";

import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
const SCRIPT_SRC = "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off";

type HCaptcha = {
  render: (container: HTMLElement, options: { sitekey: string; theme: "light" | "dark" }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    hcaptcha?: HCaptcha;
  }
}

let scriptLoad: Promise<HCaptcha> | undefined;

function loadHCaptcha(): Promise<HCaptcha> {
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.hcaptcha ? resolve(window.hcaptcha) : reject(new Error("hCaptcha didn't load.")));
    script.onerror = () => {
      scriptLoad = undefined;
      reject(new Error("hCaptcha didn't load."));
    };
    document.head.append(script);
  });
  return scriptLoad;
}

/**
 * The hCaptcha check for auth forms. It adds an `h-captcha-response` field to the form, which
 * the server action passes to Supabase as the captcha token. Tokens work once, so the widget
 * resets whenever `resetOn` changes (a new result from the action). Renders nothing when
 * NEXT_PUBLIC_HCAPTCHA_SITE_KEY isn't set (local development and tests).
 */
export function Captcha({ resetOn }: { resetOn: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<{ api: HCaptcha; id: string } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !container) return;
    let cancelled = false;
    loadHCaptcha()
      .then((api) => {
        if (cancelled) return;
        // Always light: the app has no dark mode, so a dark widget would clash on a dark-mode computer.
        widgetRef.current = { api, id: api.render(container, { sitekey: SITE_KEY, theme: "light" }) };
      })
      .catch((error) => console.error(error));
    return () => {
      cancelled = true;
      if (widgetRef.current) widgetRef.current.api.remove(widgetRef.current.id);
      widgetRef.current = null;
    };
  }, []);

  useEffect(() => {
    widgetRef.current?.api.reset(widgetRef.current.id);
  }, [resetOn]);

  if (!SITE_KEY) return null;
  return <div ref={containerRef} className="min-h-19.5" />;
}
