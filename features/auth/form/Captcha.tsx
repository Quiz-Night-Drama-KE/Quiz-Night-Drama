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

// fact: Turnstile 300xxx and 600xxx codes are failed checks worth retrying; others, like 110200, are setup errors.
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

export function useCaptchaReady() {
  const [ready, setReady] = useState(!SITE_KEY);
  const [failed, setFailed] = useState(false);
  return { ready, setReady, failed, setFailed };
}

const TURNSTILE_FLEXIBLE_MIN_WIDTH = 300;

export function Captcha({
  resetOn,
  onReadyChange,
  onFailedChange,
}: {
  resetOn: unknown;
  onReadyChange?: (ready: boolean) => void;
  onFailedChange?: (failed: boolean) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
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
        const id = api.render(container, {
          sitekey: SITE_KEY,
          theme: "light",
          appearance: "interaction-only",
          size: isCompact ? "compact" : "flexible",
          callback: () => {
            markFailed(false);
            onReadyChangeRef.current?.(true);
          },
          "expired-callback": () => onReadyChangeRef.current?.(false),
          // fact: Turnstile throws the error unless this callback handles it.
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
        if (!cancelled) onReadyChangeRef.current?.(true);
      });
    return () => {
      cancelled = true;
      if (widgetRef.current) widgetRef.current.api.remove(widgetRef.current.id);
      widgetRef.current = null;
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
