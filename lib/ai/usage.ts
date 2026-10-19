import "server-only";

import type { Host } from "@/lib/auth/host";
import { type AiResult, MODEL } from "./client";
import { aiLimitMessage } from "./limits";

export type AiFeature = "fill_round" | "editor_help" | "check_answers";

/**
 * Runs one AI request within the organization's limits: claims it first (the
 * database checks the daily allowance and per-minute rate), then records the
 * tokens it used. Failed requests still count, because they still cost.
 */
export async function withAiAllowance<T>(host: Host, orgId: string, feature: AiFeature, run: () => Promise<AiResult<T>>): Promise<AiResult<T>> {
  const { data: requestId, error } = await host.supabase.rpc("start_ai_request", { request_org_id: orgId, request_feature: feature });
  if (error || !requestId) {
    if (error && !["TNA01", "TNA02"].includes(error.code)) console.error("Couldn't start AI request", error.code, error.message);
    return { error: aiLimitMessage(error?.code) };
  }

  const result = await run();
  const { error: finishError } = await host.supabase.rpc("finish_ai_request", {
    request_id: requestId,
    request_model: result.usage?.model ?? MODEL,
    used_input_tokens: result.usage?.inputTokens ?? 0,
    used_output_tokens: result.usage?.outputTokens ?? 0,
    request_succeeded: "data" in result,
  });
  if (finishError) console.error("Couldn't record AI usage", finishError.code, finishError.message);
  return result;
}
