import type { Role } from "@/lib/account/identity/identity";

export type OrganizationChoice = { id: string; name: string; role: Role };
export type PendingInvitation = { id: string; orgId: string; organizationName: string; role: Role; invitedBy: string };
