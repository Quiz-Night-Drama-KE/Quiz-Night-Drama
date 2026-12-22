"use client";

import { useEffect, useRef, useState } from "react";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileOptions = {
  sitekey: string;
  theme: "light" | "dark" | "auto";
  appearance: "always" | "execute" | "interaction-only";
  size: "normal" | "compact" | "flexible";
  callback: () => void;
  "expired-callback": () => void;
  "error-callback": (code: string) => boolean;
};

type Turnstile = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/**
 * Turnstile codes 300xxx and 600xxx mean the check failed in the browser (for example it was reset
 * mid-challenge because someone pressed the button early). A fresh check usually passes. Other codes,
 * such as 110200 (address not allowed), are setup problems, so retrying would loop.
 */
export function isRetryableTurnstileError(code: string): boolean {
  return /^[36]\d{5}$/.test(code);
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
 * Whether the form can be sent yet: true once the check passes, or straight away when there's no
 * check (no site key). Pass `setReady` to the Captcha and `ready` to the submit button.
 */
export function useCaptchaReady() {
  const [ready, setReady] = useState(!SITE_KEY);
  const [failed, setFailed] = useState(false);
  return { ready, setReady, failed, setFailed };
}

/**
 * The Cloudflare Turnstile check for auth forms. It adds a `cf-turnstile-response` field to the
 * form, which the server action passes to Supabase as the captcha token. Tokens work once, so the
 * widget resets whenever `resetOn` changes (a new result from the action). Renders nothing when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY isn't set (local development and tests).
 */
/** Cloudflare's flexible box is at least this wide; below it the compact box fits. */
const TURNSTILE_FLEXIBLE_MIN_WIDTH = 300;

export function Captcha({
  resetOn,
  onReadyChange,
  onFailedChange,
}: {
  resetOn: unknown;
  onReadyChange?: (ready: boolean) => void;
  /** True when the check failed in a way it can't retry by itself; the form says so and offers Try again. */
  onFailedChange?: (failed: boolean) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  /** Unknown until measured. The flexible box needs 300px, so narrower cards (320px phones) get the compact box. */
  const [isCompact, setIsCompact] = useState<boolean | null>(null);
  const onReadyChangeRef = useRef(onReadyChange);
  const onFailedChangeRef = useRef(onFailedChange);
  const [isFailed, setIsFailed] = useState(false);
  const widgetRef = useRef<{ api: Turnstile; id: string } | null>(null);

  useEffect(() => {
    onReadyChangeRef.current = onReadyChange;
    onFailedChangeRef.current = onFailedChange;
  }, [onReadyChange, onFailedChange]);

  const markFailed = (failed: boolean) => {
    setIsFailed(failed);
    onFailedChangeRef.current?.(failed);
  };

  // Follows the card's width, so turning a phone or resizing a window swaps the box size when it crosses 300px.
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!SITE_KEY || !wrapper) return;
    const measure = () => setIsCompact(wrapper.clientWidth < TURNSTILE_FLEXIBLE_MIN_WIDTH);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!SITE_KEY || !container || isCompact === null) return;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        // Always light: the app has no dark mode, so a dark widget would clash on a dark-mode computer.
        const id = api.render(container, {
          sitekey: SITE_KEY,
          theme: "light",
          // Invisible unless Cloudflare needs the person to tick a box; the submit button shows the wait.
          appearance: "interaction-only",
          size: isCompact ? "compact" : "flexible",
          callback: () => {
            markFailed(false);
            onReadyChangeRef.current?.(true);
          },
          "expired-callback": () => onReadyChangeRef.current?.(false),
          // Handling the error stops Turnstile throwing it; a fresh check replaces the failed one.
          "error-callback": (code) => {
            onReadyChangeRef.current?.(false);
            if (!isRetryableTurnstileError(code)) {
              markFailed(true);
              return false;
            }
            api.reset(id);
            return true;
          },
        });
        widgetRef.current = { api, id };
      })
      .catch((error) => {
        console.error(error);
        // Don't lock the form if Turnstile can't load (e.g. an ad blocker): the server explains instead.
        if (!cancelled) onReadyChangeRef.current?.(true);
      });
    return () => {
      cancelled = true;
      if (widgetRef.current) widgetRef.current.api.remove(widgetRef.current.id);
      widgetRef.current = null;
      // A new box starts a new check, so the form waits for it.
      onReadyChangeRef.current?.(false);
    };
  }, [isCompact]);

  useEffect(() => {
    if (!widgetRef.current) return;
    widgetRef.current.api.reset(widgetRef.current.id);
    onReadyChangeRef.current?.(false);
  }, [resetOn]);

  const retry = () => {
    markFailed(false);
    if (widgetRef.current) widgetRef.current.api.reset(widgetRef.current.id);
  };

  if (!SITE_KEY) return null;
  return (
    <div ref={wrapperRef} className="grid min-w-0 gap-2">
      <div ref={containerRef} />
      {isFailed && (
        <p role="alert" className="flex flex-wrap items-center gap-x-2 text-sm text-danger">
          We couldn’t check you’re human.
          <button type="button" onClick={retry} className="inline-flex min-h-11 items-center font-bold text-link underline underline-offset-3">
            Try again
          </button>
        </p>
      )}
    </div>
  );
}
