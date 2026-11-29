"use server";

import { id, SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { bankFiltersSchema, type BankFilters } from "@/lib/bank/filters";
import { searchBankQuestions } from "./bankData";
import type { BankItem } from "./types";

export { addFromBank } from "./addFromBankAction";
export { getBankOverview } from "./overviewActions";

/** Past questions matching the filters that may go in this night (never asked at its venue). */
export async function searchBank(
  nightId: string,
  filters: BankFilters,
): Promise<{ items: BankItem[]; nightTexts: string[] } | { error: string }> {
  const parsed = bankFiltersSchema.safeParse(filters);
  if (!id.safeParse(nightId).success || !parsed.success)
    return { error: "Those filters didn’t work. Try again." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  return searchBankQuestions(host, nightId, parsed.data);
}
