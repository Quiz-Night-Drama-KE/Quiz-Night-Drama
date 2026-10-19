import type { Role } from "./identity";

export type Member = { userId: string; email: string; displayName: string; role: Role; joinedAt: string };

/** The roles someone may invite or remove: the owner manages admins and hosts; admins manage hosts. */
export function manageableRoles(viewerRole: Role): Role[] {
  if (viewerRole === "owner") return ["admin", "host"];
  if (viewerRole === "admin") return ["host"];
  return [];
}

/** Whether the viewer may remove this member (never themselves). The database checks again. */
export function canRemoveMember(viewer: { userId: string; role: Role }, member: Pick<Member, "userId" | "role">): boolean {
  return member.userId !== viewer.userId && manageableRoles(viewer.role).includes(member.role);
}

export type DeletionImpact = { memberCount: number; accountsDeleted: number };

/** What deleting the organization does to people, for the owner's warning. */
export function deletionWarning({ memberCount, accountsDeleted }: DeletionImpact): string {
  const others = memberCount - 1;
  const people = (count: number) => `${count} ${count === 1 ? "member" : "members"}`;
  if (others <= 0) return "Your Trivia Night account will be deleted too, and you’ll be signed out.";
  const kept = memberCount - accountsDeleted;
  if (kept === 0) return `All ${people(memberCount)}, including you, will have their Trivia Night accounts deleted and be signed out.`;
  return `${people(accountsDeleted)} whose only organization this is will have their accounts deleted. ${people(kept)} in other organizations ${kept === 1 ? "keeps their account" : "keep their accounts"} there.`;
}
