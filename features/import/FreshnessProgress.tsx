import { Progress } from "@/components/ui/progress";

/** Real progress of the out-of-date check: questions go to AI in groups, and each finished group fills the bar. */
export function FreshnessProgress({
  checked,
  total,
}: Readonly<{ checked: number; total: number }>) {
  // Matches the "decided" progress just below it: same heading, bar and caption styles.
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-extrabold">
          AI is checking for out-of-date answers
        </h3>
        <span className="text-sm text-ink-600 tabular-nums">
          {checked} of {total} checked
        </span>
      </div>
      <Progress aria-label="Out-of-date check" value={checked} max={total} />
      <p className="text-sm text-ink-600">
        Questions it flags move to review. Takes about 15-20 seconds to complete
      </p>
    </div>
  );
}
