import "server-only";
import { commonReasons, feedbackSection, type Rejection, type RejectionReason } from "@/lib/ai/rejections";
import type { Host } from "@/lib/auth/host";

export { id, SIGNED_OUT } from "@/lib/actions/common";
const AVOID_LIMIT = 150;

export async function textsToAvoid(supabase: Host["supabase"], nightId: string, orgId: string): Promise<string[]> {
  const [{ data: night }, { data: recent }] = await Promise.all([
    supabase.from("questions").select("text").eq("night_id", nightId),
    supabase.from("questions").select("text").eq("org_id", orgId).order("created_at", { ascending: false }).limit(AVOID_LIMIT),
  ]);
  return [...new Set([...(night ?? []), ...(recent ?? [])].map((row) => row.text))].slice(0, AVOID_LIMIT);
}

export async function hostFeedback(supabase: Host["supabase"], orgId: string, topic: string): Promise<string> {
  const topicPattern = topic.replaceAll(/[%_\\]/g, String.raw`\$&`);
  const [{ data: forTopic }, { data: recent }] = await Promise.all([
    supabase
      .from("rejections")
      .select("question_text, answer, reasons, note")
      .eq("org_id", orgId)
      .ilike("topic", topicPattern)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase.from("rejections").select("reasons").eq("org_id", orgId).order("created_at", { ascending: false }).limit(200),
  ]);
  const topicRejections: Rejection[] = (forTopic ?? []).map((row) => ({
    question: row.question_text,
    answer: row.answer,
    reasons: row.reasons as RejectionReason[],
    note: row.note,
  }));
  return feedbackSection(topicRejections, commonReasons(recent ?? []));
}

const MAX_FIELD_LENGTH = 300;

export function capStrings(value: unknown): unknown {
  if (typeof value === "string") return value.slice(0, MAX_FIELD_LENGTH);
  if (Array.isArray(value)) return value.slice(0, 10).map(capStrings);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, capStrings(item)]));
  return value;
}

export function capFields(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).map(([key, item]) => [key, capStrings(item)]));
}
