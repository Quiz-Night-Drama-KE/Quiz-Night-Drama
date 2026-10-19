import { Notice } from "@/components/ui/notice";
import type { AiCheck } from "@/lib/ai/aiCheck";

const VERDICTS = {
  ok: { title: "AI: looks right", tone: "success" },
  unsure: { title: "AI isn’t sure", tone: "warning" },
  wrong: { title: "AI thinks this answer is wrong", tone: "danger" },
} as const;

/** Shows what AI said about a question, with an optional action such as using its suggested answer. */
export function AiNote({ check, children }: { check: AiCheck; children?: React.ReactNode }) {
  const verdict = VERDICTS[check.verdict];
  const title = check.applied ? "Answer changed to AI’s suggestion" : check.by === "writer" ? "AI flagged this while writing it" : verdict.title;
  return (
    <Notice tone={check.applied ? "success" : verdict.tone} title={title} action={children}>
      {check.note}
    </Notice>
  );
}
