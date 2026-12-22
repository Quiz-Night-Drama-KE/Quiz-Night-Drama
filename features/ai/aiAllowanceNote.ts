import "server-only";
import { type AllowanceNote, allowanceNote } from "@/lib/ai/allowance";
import { aiAllowance } from "@/lib/ai/usage";
import { getHost } from "@/lib/auth/host";

/** Today's AI allowance as a note for the AI buttons, or null while there's plenty left. */
export async function getAiAllowanceNote(): Promise<AllowanceNote | null> {
  const host = await getHost();
  const allowance = host ? await aiAllowance(host) : null;
  return allowance ? allowanceNote(allowance.used, allowance.limit) : null;
}
