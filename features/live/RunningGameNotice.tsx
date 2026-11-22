"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { abandonGame } from "./actions";

/** At the top of Plan while a game is running: get back to it, or end it. */
export function RunningGameNotice({ gameId, title }: Readonly<{ gameId: string; title: string }>) {
  const router = useRouter();
  return (
    <Notice
      tone="warning"
      role="status"
      className="mb-5"
      title={`${title} is live right now`}
      action={
        <div className="flex flex-wrap gap-2">
          <Link href="/live/game" className={buttonVariants({ size: "sm" })}>
            Resume
          </Link>
          <ConfirmDialog
            trigger={
              <Button variant="destructive" size="sm">
                End
              </Button>
            }
            title="End this quiz without saving?"
            description="Scores are deleted and questions won’t be marked as used. The quiz goes back to Quiz nights as a draft."
            confirmLabel="End quiz"
            typeToConfirm="end quiz"
            onConfirm={async () => {
              const result = await abandonGame(gameId);
              if (!result.error) router.refresh();
              return result;
            }}
          />
        </div>
      }
    >
      Only one night can run at a time. Resume it, or end it to start another.
    </Notice>
  );
}
