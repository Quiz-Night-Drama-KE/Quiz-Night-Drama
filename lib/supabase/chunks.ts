// fact: Supabase sends filters in the URL, which has a length limit.
const CHUNK = 200;

export function chunks(ids: string[]): string[][] {
  const out: string[][] = [];
  for (let start = 0; start < ids.length; start += CHUNK) out.push(ids.slice(start, start + CHUNK));
  return out;
}
