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

/** What a form action returns: a message for the whole form, one per field, or a confirmation. */
export type FormResult<Field extends string = string> = ActionResult & {
  errors?: Partial<Record<Field, string>>;
  message?: string;
};

/** The first message for each field of a failed form parse. */
export function fieldErrors<Field extends string>(issues: z.core.$ZodIssue[]): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const issue of issues) errors[issue.path[0] as Field] ??= issue.message;
  return errors;
}
