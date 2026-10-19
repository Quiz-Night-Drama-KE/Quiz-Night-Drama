import type { Role } from "./identity";

export type Member = { userId: string; email: string; displayName: string; role: Role; joinedAt: string };

/** Owners and admins may remove anyone except the owner and themselves (the database checks again). */
export function canRemoveMember(viewer: { userId: string; role: Role }, member: Pick<Member, "userId" | "role">): boolean {
  return viewer.role !== "host" && member.role !== "owner" && member.userId !== viewer.userId;
}
