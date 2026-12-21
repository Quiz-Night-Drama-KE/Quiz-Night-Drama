import { LoaderCircleIcon, SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import type { AiChange } from "../review";

/** What AI has done for one question, and the one-click fix it can still offer. */
export type ImportCardAi = {
  /** What AI changed on this question, if anything. */
  change?: AiChange;
  /** Where AI found today's answer, for an updated out-of-date question. */
  source?: { title: string; url: string };
  /** The one-click AI fix this question can have: fill its answer, or update an out-of-date one to today's. */
  fix?: AiChange | null;
  isFixing?: boolean;
  onFixAndApprove?: () => void;
};

const AI_FIX_LABEL: Record<AiChange, string> = {
  answer: "Review with AI",
  update: "Review with AI",
};

const AI_CHANGE_NOTE: Record<AiChange, string> = {
  answer: "Answer filled in by AI. Check it’s right.",
  update: "Answer updated by AI to today’s. Check it’s right.",
};

type AiFixButtonProps = { fix: AiChange; isFixing: boolean; onFixAndApprove?: () => void };

/** The link that has AI fix this question and keep it. */
export function AiFixButton({ fix, isFixing, onFixAndApprove }: Readonly<AiFixButtonProps>) {
  return (
    <Button variant="link" size="sm" disabled={isFixing} onClick={onFixAndApprove}>
      {isFixing ? (
        <LoaderCircleIcon aria-hidden className="animate-spin" />
      ) : (
        <SparklesIcon aria-hidden />
      )}
      {isFixing ? "AI is working…" : AI_FIX_LABEL[fix]}
    </Button>
  );
}

/** Tells the host AI changed the answer, and where it found it. */
export function AiChangeNote({ change, source }: Readonly<{ change: AiChange; source?: ImportCardAi["source"] }>) {
  return (
    <Notice tone="info">
      {AI_CHANGE_NOTE[change]}
      {source && (
        <>
          {" "}
          Source:{" "}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-link underline underline-offset-2"
          >
            {source.title}
          </a>
        </>
      )}
    </Notice>
  );
}
