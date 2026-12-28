import "server-only";
import { type AllowanceNote, allowanceNote } from "@/lib/ai/allowance";
import { aiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";

export async function getAiAllowanceNote(): Promise<AllowanceNote | null> {
  const host = await getHost();
  const allowance = host ? await aiAllowance(host) : null;
  return allowance ? allowanceNote(allowance.used, allowance.limit) : null;
}
