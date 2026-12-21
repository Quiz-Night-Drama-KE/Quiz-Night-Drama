import { vi } from "vitest";

/** One query a server action made: its table, what it did and the filters it applied. */
export type FakeQuery = {
  table: string;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  payload?: unknown;
  filters: [string, ...unknown[]][];
};

type Result = { data?: unknown; error?: { code?: string; message: string } | null; count?: number | null };
type Handler = (query: FakeQuery) => Result | undefined;

const CHAIN = ["eq", "neq", "in", "gte", "lte", "is", "not", "order", "limit", "ilike", "or", "range"] as const;

/**
 * A stand-in for the Supabase client in server action tests. Every query is
 * recorded in `queries`; `respond` decides what each one returns (default: no rows).
 */
export function fakeSupabase(respond: Handler = () => undefined) {
  const queries: FakeQuery[] = [];
  const rpc = vi.fn(async (_name: string, _args: unknown) => ({
    data: null as unknown,
    error: null as { code?: string; message: string } | null,
  }));
  const from = vi.fn((table: string) => {
    const query: FakeQuery = { table, action: "select", filters: [] };
    queries.push(query);
    const resolve = () => Promise.resolve({ data: null, error: null, count: null, ...respond(query) });
    const builder: Record<string, unknown> = {
      select: () => builder,
      insert: (payload: unknown) => Object.assign(query, { action: "insert", payload }) && builder,
      update: (payload: unknown) => Object.assign(query, { action: "update", payload }) && builder,
      upsert: (payload: unknown) => Object.assign(query, { action: "upsert", payload }) && builder,
      delete: () => Object.assign(query, { action: "delete" }) && builder,
      maybeSingle: resolve,
      single: resolve,
      then: (onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) => resolve().then(onFulfilled, onRejected),
    };
    for (const method of CHAIN) {
      builder[method] = (...args: unknown[]) => {
        query.filters.push([method, ...args]);
        return builder;
      };
    }
    return builder;
  });
  return { supabase: { from, rpc } as never, queries, rpc };
}

/** True when the query filtered `column` by `value` with eq. */
export const hasEq = (query: FakeQuery, column: string, value: unknown) => query.filters.some(([method, col, val]) => method === "eq" && col === column && val === value);
