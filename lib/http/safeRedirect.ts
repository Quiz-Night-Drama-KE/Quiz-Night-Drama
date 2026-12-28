export function safeRedirectPath(next: string | null, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f]/.test(next)) return fallback;
  try {
    const resolved = new URL(next, "https://placeholder.invalid");
    return resolved.origin === "https://placeholder.invalid" ? next : fallback;
  } catch {
    return fallback;
  }
}
