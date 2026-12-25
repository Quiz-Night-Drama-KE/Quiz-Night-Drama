import "server-only";

import type { Host } from "@/lib/auth/host";
import { createAdminClient } from "@/lib/supabase/admin";
import { type AiResult, MODEL } from "./client";
import { AI_LIMIT_CODES, aiLimitMessage } from "./limits";

export type AiFeature = "fill_round" | "editor_help" | "check_answers" | "tag_topics";

const EXPECTED_LIMIT_CODES: string[] = Object.values(AI_LIMIT_CODES);

/**
 * Runs one AI request within the organization's limits: claims it first (the
 * database checks the daily allowance and per-minute rate), then records the
 * tokens it used. Failed requests still count, because they still cost.
 */
export async function withAiAllowance<T>(host: Host, orgId: string, feature: AiFeature, run: () => Promise<AiResult<T>>): Promise<AiResult<T>> {
  // With the secret key: only the app server may claim allowance, so browsers can't use it up without an AI request.
  const { data: requestId, error } = await createAdminClient().rpc("start_ai_request", {
    request_user_id: host.userId,
    request_org_id: orgId,
    request_feature: feature,
  });
  if (error || !requestId) {
    if (error && !EXPECTED_LIMIT_CODES.includes(error.code)) console.error("Couldn't start AI request", error.code, error.message);
    return { error: aiLimitMessage(error?.code), limited: EXPECTED_LIMIT_CODES.includes(error?.code ?? "") };
  }

  const result = await run();
  // With the secret key: browsers may not record usage themselves.
  const { error: finishError } = await createAdminClient().rpc("finish_ai_request", {
    request_id: requestId,
    request_model: result.usage?.model ?? MODEL,
    used_input_tokens: result.usage?.inputTokens ?? 0,
    used_output_tokens: result.usage?.outputTokens ?? 0,
    request_succeeded: "data" in result,
  });
  if (finishError) console.error("Couldn't record AI usage", finishError.code, finishError.message);
  return result;
}

/** Units used in the last 24 hours and the organization's allowance, or null if unavailable. */
export async function aiAllowance(host: Host): Promise<{ used: number; limit: number } | null> {
  const { data, error } = await host.supabase.rpc("ai_allowance", { target_org_id: host.orgId });
  const row = data?.[0];
  if (error || !row) return null;
  return { used: row.used, limit: row.daily_limit };
}
