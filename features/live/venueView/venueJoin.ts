import "server-only";

import { headers } from "next/headers";
import { networkInterfaces } from "node:os";

/** The join link without its scheme or query, for reading out on screen. */
export function joinAddressOf(joinUrl: string): string {
  const url = new URL(joinUrl);
  return url.host + url.pathname;
}

/**
 * True for addresses only reachable on this computer or local network (localhost, a Mac's
 * name.local, or a private IP like 192.168.x.x), which the dev server serves over plain http.
 */
export function isLocalHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.endsWith(".local") || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name);
}

/** True for addresses that only reach this computer itself (localhost, 127.x): a phone can't use them. */
export function isLoopbackHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.startsWith("127.") || name === "[::1]";
}

/** This computer's address on the local network (e.g. 192.168.100.27), or null when it has none. */
export function lanAddress(interfaces = networkInterfaces()): string | null {
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) return entry.address;
    }
  }
  return null;
}

/**
 * The address teams type or scan to join. Testing locally with the venue screen open on localhost,
 * a phone can't reach "localhost" (to the phone that means itself), so the laptop's network address
 * is used instead. A deployed site has a real address and is never changed.
 */
export async function joinUrlFor(pin: string): Promise<string> {
  const requestHeaders = await headers();
  let host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "";
  if (process.env.NODE_ENV !== "production" && isLoopbackHost(host)) {
    const lan = lanAddress();
    const port = host.match(/:(\d+)$/)?.[1];
    if (lan) host = port ? `${lan}:${port}` : lan;
  }
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (isLocalHost(host) ? "http" : "https");
  return `${protocol}://${host}/join?pin=${pin}`;
}
