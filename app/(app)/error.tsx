"use client";

import { ErrorState } from "@/features/shell/ErrorState";

/** A host page failed: the navigation stays, and nothing they saved is lost. */
export default function HostError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      message="This page didn’t load. Everything you’ve saved is safe, and a running game keeps going for the teams. Try again, or go back to Quiz nights."
      home={{ href: "/plan", label: "Go to Quiz nights" }}
    />
  );
}
