import "server-only";

import { headers } from "next/headers";
import { networkInterfaces } from "node:os";

export function joinAddressOf(joinUrl: string): string {
  const url = new URL(joinUrl);
  return url.host + url.pathname;
}

export function isLocalHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.endsWith(".local") || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name);
}

export function isLoopbackHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.startsWith("127.") || name === "[::1]";
}

export function lanAddress(interfaces = networkInterfaces()): string | null {
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) return entry.address;
    }
  }
  return null;
}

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
