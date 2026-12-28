export function captchaToken(formData: FormData): string | undefined {
  return String(formData.get("cf-turnstile-response") ?? "") || undefined;
}

export const CAPTCHA_FAILED = "captcha_failed";
export const CAPTCHA_MESSAGE = "Complete the “I am human” check, then try again.";
