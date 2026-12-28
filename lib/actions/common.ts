import { z } from "zod";

export const SIGNED_OUT =
  "You’ve been signed out. Log in again to keep working.";

export const UNIQUE_VIOLATION = "23505";

export const id = z.uuid();

export type ActionResult = { error?: string };

export type FormResult<Field extends string = string> = ActionResult & {
  errors?: Partial<Record<Field, string>>;
  message?: string;
};

export function fieldErrors<Field extends string>(issues: z.core.$ZodIssue[]): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const issue of issues) errors[issue.path[0] as Field] ??= issue.message;
  return errors;
}
