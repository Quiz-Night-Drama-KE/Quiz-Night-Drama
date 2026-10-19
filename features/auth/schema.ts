import { z } from "zod";

export const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter an email address like name@example.com."));

/** Sign-in accepts any password; the rules only apply when one is created. */
export const currentPassword = z.string().min(1, "Enter your password.");

export const PASSWORD_RULES = [
  { key: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { key: "mix", label: "A letter and a number", test: (value: string) => /[a-z]/i.test(value) && /\d/.test(value) },
] as const;

export const newPassword = z
  .string()
  .min(1, "Enter a password.")
  .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), "Use at least 8 characters, with a letter and a number.");

export const signInSchema = z.object({ email, password: currentPassword });
export const displayName = z.string().trim().min(1, "Enter your name.").max(80, "Keep your name to 80 characters.");
export const organizationName = z.string().trim().min(1, "Enter your organization’s name.").max(120, "Keep the name to 120 characters.");

export const signUpSchema = z.object({ name: displayName, organization: organizationName, email, password: newPassword });
export const welcomeSchema = z.object({ name: displayName, password: newPassword, invitation: z.uuid("This invitation link isn’t valid. Ask for a new one.") });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ password: newPassword });

export type AuthField = "email" | "password" | "name" | "organization";

export type AuthFormState = {
  /** One message per field, plus "form" for problems that aren't about one field. */
  errors?: Partial<Record<AuthField | "form", string>>;
  /** The email the person typed, so the form keeps it after a failed attempt. */
  email?: string;
  /** Set when the action finished and the page should show its next step. */
  done?: boolean;
};

/** Turns Zod issues into one message per field, keeping the first for each. */
export function fieldErrors(error: z.ZodError): AuthFormState["errors"] {
  const errors: AuthFormState["errors"] = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as AuthField;
    errors[field] ??= issue.message;
  }
  return errors;
}
