"use client";

import { ErrorState } from "@/features/shell/ErrorState";

/** A team's phone hit an error: their answers are already saved on the server. */
export default function PlayError({ error, retry }: Readonly<{ error: unknown; retry: () => void }>) {
  return (
    <ErrorState
      error={error}
      retry={retry}
      title="Hold on a moment"
      message="Your phone lost track of the game. Your answers so far are saved. Tap Try again to rejoin, or check your connection."
    />
  );
}
