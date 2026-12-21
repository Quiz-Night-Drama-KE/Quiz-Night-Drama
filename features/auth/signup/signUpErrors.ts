import { CAPTCHA_FAILED, CAPTCHA_MESSAGE } from "../form/captchaToken";

/** What went wrong with a sign-up, in terms the person can act on. */
export function signUpErrorMessage(error: { status?: number; code?: string; message: string }): string {
  if (error.code === CAPTCHA_FAILED) return CAPTCHA_MESSAGE;
  if (/sending.*email|email.*send/i.test(error.message)) {
    return "We couldn’t send the confirmation email to that address. Check it’s right, or try another email.";
  }
  if (error.status === 429 || error.code === "over_email_send_rate_limit") return "Too many sign-ups just now. Wait a few minutes, then try again.";
  if (error.code === "weak_password") return "Choose a stronger password.";
  return "Your account couldn’t be created. Try again in a minute.";
}
