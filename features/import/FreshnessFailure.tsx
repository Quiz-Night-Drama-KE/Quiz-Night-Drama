"use client";

import { Notice } from "@/components/ui/notice";
import { plural } from "./review";

/** Warning when AI couldn't check some imported questions for out-of-date answers. */
export function FreshnessFailure({ failedCount, total }: Readonly<{ failedCount: number; total: number }>) {
  if (!failedCount) return null;
  return (
    <Notice tone="warning">
      {failedCount === total
        ? "AI couldn’t check for out-of-date answers."
        : `AI couldn’t check ${plural(failedCount, "question")} of ${total} for out-of-date answers.`}{" "}
      You can still import; your library will flag them afterwards.
    </Notice>
  );
}
