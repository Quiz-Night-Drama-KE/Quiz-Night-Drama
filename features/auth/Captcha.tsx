"use client";

import { useEffect, useRef } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render: (container: HTMLElement, options: { sitekey: string; theme: "light" | "dark" | "auto" }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let scriptLoad: Promise<Turnstile> | undefined;

function loadTurnstile(): Promise<Turnstile> {
  scriptLoad ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile didn't load.")));
    script.onerror = () => {
      scriptLoad = undefined;
      reject(new Error("Turnstile didn't load."));
    };
    document.head.append(script);
  });
  return scriptLoad;
}

/**
 * The Cloudflare Turnstile check for auth forms. It adds a `cf-turnstile-response` field to the
 * form, which the server action passes to Supabase as the captcha token. Tokens work once, so the
 * widget resets whenever `resetOn` changes (a new result from the action). Renders nothing when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY isn't set (local development and tests).
 */
export function Captcha({ resetOn }: { resetOn: unknown }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<{ api: Turnstile; id: string } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !container) return;
    let cancelled = false;
    loadTurnstile()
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
  return <div ref={containerRef} className="min-h-16.25" />;
}
