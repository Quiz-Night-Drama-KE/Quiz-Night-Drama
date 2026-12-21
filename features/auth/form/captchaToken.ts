/** The token the Captcha widget added to the form, or undefined when there's none. */
export function captchaToken(formData: FormData): string | undefined {
  return String(formData.get("cf-turnstile-response") ?? "") || undefined;
}

/** Supabase rejects requests whose captcha token is missing, used or expired with this code. */
export const CAPTCHA_FAILED = "captcha_failed";
export const CAPTCHA_MESSAGE = "Complete the “I am human” check, then try again.";
