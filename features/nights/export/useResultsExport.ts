"use client";

import { useState } from "react";
import { exportNightResults } from "./exportActions";
import { type ExportFormat, saveResults } from "./exportFiles";

/** Loads the chosen nights' results and saves them in a format; busy and error are for the control to show. */
export function useResultsExport(nightIds: string[]) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function exportAs(format: ExportFormat) {
    setBusy(true);
    setError("");
    try {
      const result = await exportNightResults(nightIds);
      if (result.error || !result.sheets) setError(result.error ?? "The results couldn’t be exported. Try again.");
      else await saveResults(result.sheets, format);
    } catch {
      setError("The results couldn’t be exported. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, exportAs };
}
