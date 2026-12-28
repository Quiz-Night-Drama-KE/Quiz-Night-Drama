import { CAPTCHA_FAILED, CAPTCHA_MESSAGE } from "../form/captchaToken";

type SignInError = { status?: number; code?: string };

const MESSAGES: Record<string, string> = {
  [CAPTCHA_FAILED]: CAPTCHA_MESSAGE,
  email_not_confirmed: "Confirm your email first. Check your inbox for the link we sent.",
  invalid_credentials: "That email and password don’t match an account. Check them and try again.",
};

export function isExpectedSignInError(error: SignInError): boolean {
  return !!error.code && error.code in MESSAGES;
}

export function signInErrorMessage(error: SignInError): string {
  if (error.code && error.code in MESSAGES) return MESSAGES[error.code];
  if (error.status === 429) return "Too many login attempts just now. Wait a few minutes, then try again.";
  return "Logging in isn’t working right now. Your password may be fine. Try again in a minute.";
}
