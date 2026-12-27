import { connection } from "next/server";
import { listMyOrganizations } from "@/features/organizations/queries";
import { getHost } from "@/lib/auth/host";
import { OrganizationName } from "./OrganizationName";

export async function CurrentOrganization() {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const organization = (await listMyOrganizations(host)).find((entry) => entry.id === host.orgId);
  return organization ? <OrganizationName name={organization.name} /> : null;
}
