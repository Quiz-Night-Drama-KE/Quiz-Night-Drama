"use client";

import { useState } from "react";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { avatarFor } from "@/lib/account/avatar";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/popovers/dropdown-menu";
import { ListPanel } from "@/components/ui/layout/list-panel";
import {
  PaginationFor,
  usePagination,
} from "@/components/ui/navigation/pagination";
import { ROLE_LABELS, type Role } from "@/lib/account/identity/identity";
import { canRemoveMember, type Member } from "@/lib/account/members/members";
import { removeMember } from "./actions";
import { EditMemberDialog } from "./EditMemberDialog";

type Viewer = { userId: string; role: Role };
type MemberListProps = {
  members: Member[];
  viewer: Viewer;
  organizationName: string;
};

function MemberRow({
  member,
  viewer,
  organizationName,
}: Readonly<{ member: Member; viewer: Viewer; organizationName: string }>) {
  const [dialog, setDialog] = useState<"edit" | "remove" | null>(null);
  const name = member.displayName || member.email;
  const isYou = member.userId === viewer.userId;
  const canEdit = viewer.role === "owner" && !isYou;
  const canRemove = canRemoveMember(viewer, member);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <TeamAvatar
        {...avatarFor(member.userId)}
        className="size-10 shrink-0 ring-2 ring-ink-900"
      />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="font-bold wrap-anywhere">
          {name}
          {isYou && <span className="font-normal text-ink-600"> (you)</span>}
        </p>
        {member.displayName && (
          <p className="text-sm text-ink-600 wrap-anywhere">{member.email}</p>
        )}
      </div>
      <Chip variant="button">{ROLE_LABELS[member.role]}</Chip>
      {(canEdit || canRemove) && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${name}`}
              />
            }
          >
            <EllipsisIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {canEdit && (
              <DropdownMenuItem onClick={() => setDialog("edit")}>
                <PencilIcon aria-hidden />
                Edit name
              </DropdownMenuItem>
            )}
            {canRemove && (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setDialog("remove")}
              >
                <Trash2Icon aria-hidden />
                Remove from team
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {/* Mounted only while open, so it starts with their current name each time. */}
      {dialog === "edit" && (
        <EditMemberDialog
          userId={member.userId}
          email={member.email}
          name={member.displayName}
          open
          onOpenChange={(open) => !open && setDialog(null)}
        />
      )}
      <ConfirmDialog
        open={dialog === "remove"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Remove ${name}?`}
        description={`They lose access to ${organizationName} straight away. If it’s their only organization, their Quiz Night Drama account is deleted too. Quiz nights and questions they made stay with ${organizationName}.`}
        confirmLabel="Remove"
        onConfirm={() => removeMember(member.userId)}
      />
    </li>
  );
}

/** Everyone in the organization: avatar, name and email, role on the right, and a menu for what the viewer may do. */
export function MemberList({
  members,
  viewer,
  organizationName,
}: Readonly<MemberListProps>) {
  const pager = usePagination(members);
  return (
    <div className="grid gap-2">
      <ListPanel label="Team members">
        {pager.pageItems.map((member) => (
          <MemberRow
            key={member.userId}
            member={member}
            viewer={viewer}
            organizationName={organizationName}
          />
        ))}
      </ListPanel>
      <PaginationFor pager={pager} label="members" />
    </div>
  );
}
