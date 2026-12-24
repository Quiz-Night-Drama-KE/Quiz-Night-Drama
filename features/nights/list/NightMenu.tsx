"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CopyIcon, EllipsisIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { useDuplicateNight } from "../create/DuplicateNight";
import { deleteNights } from "../actions";
import { nightQuestionCount, questionCountLabel } from "./nightCardParts";
import type { Night } from "../queries";

/**
 * A night's ⋮ menu: Duplicate (a new night with the same rounds and questions) and, for drafts, Delete.
 * Played and imported nights are kept as the record of what happened. The live night has no menu.
 */
export function NightMenu({ night }: Readonly<{ night: Night }>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const duplicate = useDuplicateNight();
  if (night.status === "live") return null;
  const canDelete = night.status === "draft";
  if (!canDelete && !duplicate) return null;
  const count = nightQuestionCount(night);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for ${night.title}`} className="relative z-10" />}>
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {duplicate && (
            <>
              <DropdownMenuItem
                onClick={() => {
                  triggerRef.current?.focus();
                  duplicate(night);
                }}
              >
                <CopyIcon aria-hidden />
                Duplicate
              </DropdownMenuItem>
              {canDelete && <DropdownMenuSeparator />}
            </>
          )}
          {canDelete && (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                triggerRef.current?.focus();
                setIsConfirming(true);
              }}
            >
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Delete “${night.title}”?`}
        description={`This removes the night and its ${questionCountLabel(count)}. Approved questions stay in your library. You can’t undo this.`}
        confirmLabel="Delete night"
        onConfirm={async () => {
          const result = await deleteNights([night.id]);
          if (!result.error) router.refresh();
          return result;
        }}
      />
    </>
  );
}
