"use client";

import { useEffect, useState } from "react";

export function useScreenWakeLock() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSupported(typeof navigator.wakeLock?.request === "function");
  }, []);

  useEffect(() => {
    if (!supported || !enabled) return;
    let disposed = false;
    let requesting = false;
    let sentinel: WakeLockSentinel | null = null;

    const acquire = async () => {
      if (disposed || requesting || sentinel || document.visibilityState !== "visible") return;
      requesting = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        requesting = false;
        if (disposed) {
          void next.release();
          return;
        }
        sentinel = next;
        setActive(true);
        setError("");
        next.addEventListener(
          "release",
          () => {
            if (sentinel === next) {
              sentinel = null;
              setActive(false);
              if (document.visibilityState === "visible") void acquire();
            }
          },
          { once: true },
        );
      } catch {
        requesting = false;
        if (!disposed) {
          setEnabled(false);
          setActive(false);
          setError("Couldn’t keep the screen awake. Keep this page open or check your battery settings.");
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    void acquire();

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (sentinel) void sentinel.release();
      sentinel = null;
    };
  }, [enabled, supported]);

  const setKeepAwake = (value: boolean) => {
    setError("");
    setActive(false);
    setEnabled(value);
  };

  return { supported, enabled, active, error, setKeepAwake };
}
