import { NextResponse } from "next/server";
import { checkImportFreshness, freshnessGroupSchema } from "@/features/import/checks/freshnessCheck";

/**
 * Checks one group of questions in the import review for out-of-date answers.
 * A route rather than a server action: the review sends several groups at once,
 * and server actions from one page run one after another.
 */
export async function POST(request: Request) {
  const parsed = freshnessGroupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "These questions couldn’t be checked." }, { status: 400 });
  const result = await checkImportFreshness(parsed.data);
  return NextResponse.json(result, { status: "error" in result ? 502 : 200, headers: { "Cache-Control": "no-store" } });
}
