/** Errors the database raises when an AI request is over a limit (see the ai_usage migration). */
export const AI_LIMIT_CODES = { daily: "TNA01", perMinute: "TNA02" } as const;

/** The host-facing message for a failed attempt to claim an AI request. */
export function aiLimitMessage(code: string | undefined): string {
  if (code === AI_LIMIT_CODES.daily) {
    return "Your organization has used today’s AI allowance. It frees up gradually over the next 24 hours. You can keep writing by hand.";
  }
  if (code === AI_LIMIT_CODES.perMinute) {
    return "You’re using AI very quickly. Wait a minute, then try again.";
  }
  if (code === "42501") {
    return "You don’t have access to this organization’s AI features.";
  }
  return "AI isn’t available right now. Try again, or carry on by hand.";
}
