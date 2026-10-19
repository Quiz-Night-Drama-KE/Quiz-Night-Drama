"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircleIcon } from "@/components/icons";
import { GoogleLogo } from "@/components/brand/GoogleLogo";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "./actions";

function GoogleSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="lg" disabled={pending}>
      {pending ? (
        <>
          <LoaderCircleIcon aria-hidden className="animate-spin" />
          Connecting to Google…
        </>
      ) : (
        <>
          <GoogleLogo className="size-5" />
          Continue with Google
        </>
      )}
    </Button>
  );
}

export function GoogleButton() {
  return (
    <form action={signInWithGoogle} className="grid">
      <GoogleSubmit />
    </form>
  );
}

export function OrDivider() {
  return (
    <p className="flex items-center gap-3 text-sm text-ink-600 before:h-px before:flex-1 before:bg-ink-200 after:h-px after:flex-1 after:bg-ink-200">
      or use your email
    </p>
  );
}
