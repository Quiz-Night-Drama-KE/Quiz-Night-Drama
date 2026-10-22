"use client";

import { useEffect } from "react";
import { ErrorState } from "@/features/shell/ErrorState";

/** The venue screen runs unattended, so it retries by itself every 10 seconds. */
export default function ScreenError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => {
    const timer = setInterval(() => retry(), 10_000);
    return () => clearInterval(timer);
  }, [retry]);
  return <ErrorState error={error} retry={retry} title="Reconnecting…" message="The venue screen lost its connection. It will try again by itself every few seconds." />;
}
