"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
import { createDemoNight } from "./actions";

/** Makes a ready-to-go sample quiz night and opens it. */
export function DemoNightButton({
  variant = "outline",
  size,
}: Readonly<{ variant?: React.ComponentProps<typeof Button>["variant"]; size?: React.ComponentProps<typeof Button>["size"] }>) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const make = () =>
    startTransition(async () => {
      setError("");
      const result = await createDemoNight();
      // On success the action redirects to the new night, so only a failure comes back.
      if (result?.error) setError(result.error);
    });
  return (
    <>
      <Button variant={variant} size={size} onClick={make} disabled={isPending}>
        {isPending ? "Making the demo…" : "Try a demo night"}
      </Button>
      <FormMessage>{error}</FormMessage>
    </>
  );
}
