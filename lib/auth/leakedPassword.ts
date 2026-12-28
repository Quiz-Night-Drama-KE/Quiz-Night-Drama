import { createHash } from "node:crypto";

export const LEAKED_PASSWORD_MESSAGE = "That password has appeared in a data leak on another site. Choose a different one.";

const PREFIX_LENGTH = 5;
const TIMEOUT_MS = 2000;

export async function isLeakedPassword(password: string): Promise<boolean> {
  // fact: Have I Been Pwned indexes passwords by SHA-1 and only needs the first 5 characters of the hash.
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  const suffix = hash.slice(PREFIX_LENGTH);
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, PREFIX_LENGTH)}`, {
      cache: "no-store",
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const lines = (await response.text()).split(/\r?\n/);
    return lines.some((line) => {
      const [candidate, count] = line.split(":");
      return candidate === suffix && Number(count) > 0;
    });
  } catch (error) {
    console.error("Leaked password check skipped", error instanceof Error ? error.message : "unknown error");
    return false;
  }
}
