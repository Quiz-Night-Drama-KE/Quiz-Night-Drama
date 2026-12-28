export const ROLE_LABELS = { owner: "Owner", admin: "Admin" } as const;
export type Role = keyof typeof ROLE_LABELS;
export const isRole = (role: string): role is Role => role in ROLE_LABELS;

export function initialsFor(nameOrEmail: string): string {
  const base = nameOrEmail.split("@")[0] ?? "";
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  return ((parts.length > 1 ? parts[0][0] + parts[1][0] : base.slice(0, 2)) || "?").toUpperCase();
}
