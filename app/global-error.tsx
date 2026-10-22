"use client";

import "./globals.css";
import { ErrorState } from "@/features/shell/ErrorState";

/** Last resort, when even the root layout fails: it replaces the whole page, so it brings its own html and body. */
export default function GlobalError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-white text-ink-900">
        <ErrorState error={error} retry={retry} title="Quiz Night Drama is having trouble" message="Something went wrong on our side. Try again in a moment." />
      </body>
    </html>
  );
}
