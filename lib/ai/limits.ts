/** Errors the database raises when an AI request is over a limit (see the ai_usage migration). */
export const AI_LIMIT_CODES = { daily: "TNA01", perMinute: "TNA02", platform: "TNA03" } as const;

/** What each feature costs against the daily allowance. Keep in step with private.ai_feature_weight. */
export const AI_FEATURE_WEIGHTS = { fill_round: 5, check_answers: 2, editor_help: 1, tag_topics: 1 } as const;

/** The host-facing message for a failed attempt to claim an AI request. */
export function aiLimitMessage(code: string | undefined): string {
  if (code === AI_LIMIT_CODES.daily) {
    return "Your organization has used today’s AI allowance. It frees up gradually over the next 24 hours. You can keep writing by hand.";
  }
  if (code === AI_LIMIT_CODES.platform) {
    return "AI is busy across Quiz Night Drama right now. Try again in a few minutes, or carry on by hand.";
  }
  if (code === AI_LIMIT_CODES.perMinute) {
    return "You’re using AI very quickly. Wait a minute, then try again.";
  }
  if (code === "42501") {
    return "You don’t have access to this organization’s AI features.";
  }
  return "AI isn’t available right now. Try again, or carry on by hand.";
}
