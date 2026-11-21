import { z } from "zod";

/** Shown when a server action runs without a signed-in host. */
export const SIGNED_OUT =
  "You’ve been signed out. Log in again to keep working.";

/** Postgres' code for a unique constraint violation. */
export const UNIQUE_VIOLATION = "23505";

/** Validates a row id passed to a server action. */
export const id = z.uuid();

/** What a server action returns: nothing on success, or a message to show. */
export type ActionResult = { error?: string };
