import type { ReactNode } from "react";
import { WarningIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { canApplyFix } from "@/lib/import/aiReview";
import type { QuestionDraft } from "@/lib/questions/types";
import type { Issue } from "../../issues";

type ImportCardIssuesProps = {
  issues: Issue[];
  draft: QuestionDraft;
  fixButton: ReactNode;
  firstFixableIssue: number;
  onApplyFix: (position: number) => void;
};

export function ImportCardIssues({ issues, draft, fixButton, firstFixableIssue, onApplyFix }: Readonly<ImportCardIssuesProps>) {
  return (
    <>
      {(issues.length > 0 || fixButton) && (
        <ul aria-label="Needs a look" className="grid gap-1.5 text-[0.92rem]">
          {issues.map((issue, issueIndex) => (
            <li
              key={`${issue.kind}-${issue.finding?.position ?? ""}`}
              className="flex gap-2"
            >
              <WarningIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-warning"
              />
              <div className="grid min-w-0 gap-1">
                {issue.kind === "duplicate" && issue.detail ? (
                  <Collapsible className="flex flex-wrap items-baseline gap-x-3">
                    <p className="text-ink-700">
                      <b className="text-ink-900">{issue.label}</b>
                    </p>
                    <CollapsibleTrigger
                      render={<Button variant="link" size="sm" />}
                    >
                      Show the question it matches
                    </CollapsibleTrigger>
                    <CollapsibleContent className="basis-full pt-1 text-ink-700">
                      “{issue.detail}”
                    </CollapsibleContent>
                  </Collapsible>
                ) : (
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="text-ink-700">
                      <b className="text-ink-900">{issue.label}</b>
                      {issue.detail && <>: {issue.detail}</>}
                      {issue.finding?.fix?.text && (
                        <> Suggested wording: “{issue.finding.fix.text}”.</>
                      )}
                      {issue.finding?.fix?.answer && (
                        <> Suggested answer: “{issue.finding.fix.answer}”.</>
                      )}
                    </p>
                    {issueIndex === firstFixableIssue && fixButton}
                  </div>
                )}
                {issue.finding && canApplyFix(draft, issue.finding) && (
                  <Button
                    variant="link"
                    size="sm"
                    className="justify-self-start"
                    onClick={() => onApplyFix(issue.finding!.position)}
                  >
                    Use suggestion
                  </Button>
                )}
              </div>
            </li>
          ))}
          {fixButton && firstFixableIssue === -1 && (
            <li>
              {fixButton}
            </li>
          )}
        </ul>
      )}
    </>
  );
}
