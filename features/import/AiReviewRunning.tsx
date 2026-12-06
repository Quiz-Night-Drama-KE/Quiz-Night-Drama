import { SparklesIcon } from "@/components/icons";
import { Progress } from "@/components/ui/progress";

/** The only thing on the Review step while AI works through the questions: how far it has got. */
export function AiReviewRunning({ checked, total }: Readonly<{ checked: number; total: number }>) {
  return (
    <section aria-label="AI review" className="grid gap-2 py-4">
      <p className="flex items-center gap-2 font-bold">
        <SparklesIcon aria-hidden className="text-indigo-700" />
        AI is reviewing your questions and filling in the right answers
      </p>
      <Progress aria-label="Questions reviewed by AI" value={checked} max={Math.max(total, 1)} />
      <p role="status" className="text-sm text-ink-600 tabular-nums">
        {checked} of {total} checked
      </p>
    </section>
  );
}
