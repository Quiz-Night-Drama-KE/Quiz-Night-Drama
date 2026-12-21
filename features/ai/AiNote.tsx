import { Notice } from "@/components/ui/feedback/notice";
import type { AiCheck } from "@/lib/ai/aiCheck";

const VERDICTS = {
  ok: { title: "AI: looks right", tone: "success" },
  unsure: { title: "AI isn’t sure", tone: "warning" },
  wrong: { title: "AI thinks this answer is wrong", tone: "danger" },
} as const;

function noteTitle(check: AiCheck, verdictTitle: string): string {
  if (check.applied) return "Answer changed to AI’s suggestion";
  if (check.by === "writer") return "AI flagged this while writing it";
  return verdictTitle;
}

/** Shows what AI said about a question, with an optional action such as using its suggested answer. */
export function AiNote({ check, children }: Readonly<{ check: AiCheck; children?: React.ReactNode }>) {
  const verdict = VERDICTS[check.verdict];
  const title = noteTitle(check, verdict.title);
  return (
    <Notice tone={check.applied ? "success" : verdict.tone} title={title} action={children}>
      {check.note}
    </Notice>
  );
}
