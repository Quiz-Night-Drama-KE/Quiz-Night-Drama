/** The most rows Supabase returns from one request (`max_rows` in supabase/config.toml). */
export const PAGE_SIZE = 1000;

/**
 * Reads every row of a query (or the first `max`), a page at a time, since Supabase silently stops
 * at 1000 rows even when a larger limit is asked for. The query must have a stable order.
 * Returns null if any page fails.
 */
export async function selectAllPages<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
  max = Number.POSITIVE_INFINITY,
): Promise<Row[] | null> {
  const rows: Row[] = [];
  for (let from = 0; from < max; from += PAGE_SIZE) {
    const { data, error } = await page(from, Math.min(from + PAGE_SIZE, max) - 1);
    if (error) return null;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}
