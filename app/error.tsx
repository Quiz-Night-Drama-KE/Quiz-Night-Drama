"use client";

import { ErrorState } from "@/features/shell/ErrorState";

/** Any other page that failed (sign-in, legal pages). */
export default function RootError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  return <ErrorState error={error} retry={retry} message="This page didn’t load. Try again in a moment." home={{ href: "/", label: "Go to the start" }} />;
}
