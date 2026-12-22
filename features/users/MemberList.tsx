"use client";

import { useState } from "react";
import { EllipsisIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { AVATAR_COUNT, TEAM_COLOURS, TeamAvatar } from "@/components/brand/TeamAvatar";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import { canRemoveMember, type Member } from "@/lib/account/members";
import { removeMember } from "./actions";
import { EditMemberDialog } from "./EditMemberDialog";

type Viewer = { userId: string; role: Role };
type MemberListProps = { members: Member[]; viewer: Viewer; organizationName: string };

/** The same team avatar for a person every time, picked from their id. */
export function avatarFor(userId: string): { avatar: number; colour: number } {
  let hash = 0;
  for (const character of userId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return { avatar: hash % AVATAR_COUNT, colour: Math.floor(hash / AVATAR_COUNT) % TEAM_COLOURS.length };
}

function MemberRow({ member, viewer, organizationName }: Readonly<{ member: Member; viewer: Viewer; organizationName: string }>) {
  const [dialog, setDialog] = useState<"edit" | "remove" | null>(null);
  const name = member.displayName || member.email;
  const isYou = member.userId === viewer.userId;
  const canEdit = viewer.role === "owner" && !isYou;
  const canRemove = canRemoveMember(viewer, member);
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <TeamAvatar {...avatarFor(member.userId)} className="size-10 shrink-0 ring-2 ring-ink-900" />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className="font-bold [overflow-wrap:anywhere]">
          {name}
          {isYou && <span className="font-normal text-ink-600"> (you)</span>}
        </p>
        {member.displayName && <p className="text-sm text-ink-600 [overflow-wrap:anywhere]">{member.email}</p>}
      </div>
      <Chip variant={member.role === "host" ? "default" : "button"}>{ROLE_LABELS[member.role]}</Chip>
      {(canEdit || canRemove) && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`} />}>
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
              <DropdownMenuItem variant="destructive" onClick={() => setDialog("remove")}>
                <Trash2Icon aria-hidden />
                Remove from team
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {/* Mounted only while open, so it starts with their current name each time. */}
      {dialog === "edit" && <EditMemberDialog userId={member.userId} email={member.email} name={member.displayName} open onOpenChange={(open) => !open && setDialog(null)} />}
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
export function MemberList({ members, viewer, organizationName }: Readonly<MemberListProps>) {
  const pager = usePagination(members);
  return (
    <div className="grid gap-2">
      <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200 bg-white">
        {pager.pageItems.map((member) => (
          <MemberRow key={member.userId} member={member} viewer={viewer} organizationName={organizationName} />
        ))}
      </ul>
      <PaginationFor pager={pager} label="members" />
    </div>
  );
}
