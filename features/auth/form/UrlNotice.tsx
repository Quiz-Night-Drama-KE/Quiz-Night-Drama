"use client";

import { useSearchParams } from "next/navigation";
import { FormMessage } from "./FormMessage";

const NOTICES: Record<string, string> = {
  callback:
    "That link has expired or was already used. Log in, or ask for a new link.",
  google: "Google sign-in isn’t available right now. Use your email instead.",
  deleted: "Your organization and account have been deleted.",
};

/** Explains why someone landed back on sign-in, from ?error= in the URL. Wrap it in <Suspense>. */
export function UrlNotice() {
  const error = useSearchParams().get("error");
  return <FormMessage>{error ? NOTICES[error] : undefined}</FormMessage>;
}
