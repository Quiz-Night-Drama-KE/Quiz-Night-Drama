"use client";

import { Trash2Icon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { initialsFor, ROLE_LABELS, type Role } from "@/lib/account/identity";
import { canRemoveMember, type Member } from "@/lib/account/members";
import { formatShortDate } from "@/lib/nights/title";
import { removeMember } from "./actions";
import { EditMemberDialog } from "./EditMemberDialog";

type MemberListProps = { members: Member[]; viewer: { userId: string; role: Role }; organizationName: string };

/** Everyone in the organization, with Remove for owners and admins. */
export function MemberList({ members, viewer, organizationName }: Readonly<MemberListProps>) {
  const pager = usePagination(members);
  return (
    <div className="grid gap-2">
      <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200 bg-white">
        {pager.pageItems.map((member) => {
          const name = member.displayName || member.email;
          const isYou = member.userId === viewer.userId;
          return (
            <li key={member.userId} className="flex items-start gap-3 px-4 py-3">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pink-100 text-sm font-extrabold text-magenta-700">
                {initialsFor(name)}
              </span>
              {/* Mobile first: names and emails wrap rather than being cut off; the role sits under them. */}
              <div className="grid min-w-0 flex-1 justify-items-start gap-1">
                <p className="font-bold break-all">
                  {name}
                  {isYou && <span className="font-normal text-ink-600"> (you)</span>}
                </p>
                {member.displayName && <p className="text-sm break-all text-ink-600">{member.email}</p>}
                <p className="text-sm text-ink-600">Joined {formatShortDate(member.joinedAt.slice(0, 10))}</p>
                <Chip variant={member.role === "host" ? "default" : "button"}>{ROLE_LABELS[member.role]}</Chip>
              </div>
              {viewer.role === "owner" && !isYou && <EditMemberDialog userId={member.userId} email={member.email} name={member.displayName} />}
              {canRemoveMember(viewer, member) && (
                <ConfirmDialog
                  trigger={
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${name}`} title="Remove from organization">
                      <Trash2Icon aria-hidden />
                    </Button>
                  }
                  title={`Remove ${name}?`}
                  description={`They lose access to ${organizationName} straight away. If it’s their only organization, their Quiz Night Drama account is deleted too. Quiz nights and questions they made stay with ${organizationName}.`}
                  confirmLabel="Remove"
                  onConfirm={() => removeMember(member.userId)}
                />
              )}
            </li>
          );
        })}
      </ul>
      <PaginationFor pager={pager} label="members" />
    </div>
  );
}
