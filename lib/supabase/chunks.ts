/** Ids per database request, so each request's address stays short. */
const CHUNK = 200;

/** Splits ids for `.in()` filters, one request per chunk. */
export function chunks(ids: string[]): string[][] {
  const out: string[][] = [];
  for (let start = 0; start < ids.length; start += CHUNK) out.push(ids.slice(start, start + CHUNK));
  return out;
}
