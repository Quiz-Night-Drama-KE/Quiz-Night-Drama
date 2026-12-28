"use client";

import "./globals.css";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { ErrorState } from "@/features/shell/ErrorState";

export default function GlobalError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-dvh bg-white text-ink-900">
        <ErrorState error={error} retry={retry} title="Quiz Night Drama is having trouble" message="Something went wrong on our side. Try again in a moment." />
      </body>
    </html>
  );
}
