import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { WelcomeTour } from "./WelcomeTour";

export async function CurrentWelcomeTour() {
  await connection();
  const host = await getHost();
  if (!host) return null;
  return <WelcomeTour userId={host.userId} />;
}
