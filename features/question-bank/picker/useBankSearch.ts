"use client";

import { useCallback, useEffect, useState } from "react";
import type { BankFilters } from "@/lib/bank/filters";
import { searchBank } from "./actions";
import { getBankOverview } from "../tagging/overviewActions";
import type { BankItem, BankOverview } from "../types";

/** Loads the topic list once, then the matching past questions whenever the filters change (typing waits a moment). */
export function useBankSearch(nightId: string, filters: BankFilters) {
  const [overview, setOverview] = useState<BankOverview | null>(null);
  const [results, setResults] = useState<{ items: BankItem[]; nightTexts: string[] } | null>(null);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(true);

  const loadOverview = useCallback(async () => {
    const result = await getBankOverview();
    if ("error" in result) setError(result.error);
    else setOverview(result);
  }, []);

  useEffect(() => {
    // Loading data when the dialog opens is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOverview();
  }, [loadOverview]);

  const { topic, keyword, type, difficulty } = filters;
  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(
      async () => {
        setIsSearching(true);
        const result = await searchBank(nightId, { topic, keyword, type, difficulty });
        if (!isCurrent) return;
        setIsSearching(false);
        if ("error" in result) setError(result.error);
        else {
          setError("");
          setResults(result);
        }
      },
      keyword ? 300 : 0,
    );
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [nightId, topic, keyword, type, difficulty]);

  return { overview, results, error, isSearching, reloadOverview: loadOverview };
}
