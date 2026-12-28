import { NextResponse } from "next/server";
import { checkImportFreshness, freshnessGroupSchema, type FreshnessFailure } from "@/features/import/checks/freshnessCheck";

const NO_STORE = { "Cache-Control": "no-store" };

const FAILURE_STATUS: Record<FreshnessFailure["reason"], number> = { signed_out: 401, limited: 429, ai_failed: 502 };

// fact: Server actions from one page run one after another; a route lets the review's groups run at once.
export async function POST(request: Request) {
  const parsed = freshnessGroupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "These questions couldn’t be checked." }, { status: 400 });
  const result = await checkImportFreshness(parsed.data);
  if ("reasons" in result) return NextResponse.json(result, { headers: NO_STORE });
  const status = FAILURE_STATUS[result.reason];
  const headers = status === 429 ? { ...NO_STORE, "Retry-After": "60" } : NO_STORE;
  return NextResponse.json({ error: result.error }, { status, headers });
}
