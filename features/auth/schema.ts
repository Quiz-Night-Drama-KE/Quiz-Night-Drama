import { z } from "zod";

export const email = z
  .string()
  .trim()
  .min(1, "Enter your email.")
  .pipe(z.email("Enter an email address like name@example.com."));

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
  errors?: Partial<Record<AuthField | "form", string>>;
  email?: string;
  done?: boolean;
};

