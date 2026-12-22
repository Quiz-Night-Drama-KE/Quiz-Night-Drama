import { type BankFilters, bankFiltersSchema } from "@/lib/bank/filters";

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

/** The Questions page's filters and page number from its address. Anything unreadable is ignored. */
export function parseLibraryParams(params: RawParams): { filters: BankFilters; page: number } {
  const candidate = {
    keyword: first(params.q) || undefined,
    topic: first(params.topic) || undefined,
    type: first(params.type) || undefined,
    difficulty: first(params.difficulty) || undefined,
    outOfDate: first(params.outdated) === "1" ? true : undefined,
    archived: first(params.archived) === "1" ? true : undefined,
    sort: first(params.sort) || undefined,
  };
  const parsed = bankFiltersSchema.safeParse(candidate);
  const filters = parsed.success ? parsed.data : {};
  const page = Number.parseInt(first(params.page) ?? "1", 10);
  return { filters, page: Number.isFinite(page) && page > 0 ? page : 1 };
}

/** The address of a filtered page of questions; defaults are left out so the URL stays short. */
export function libraryHref(filters: BankFilters, page = 1): string {
  const query = new URLSearchParams();
  if (filters.keyword) query.set("q", filters.keyword);
  if (filters.topic) query.set("topic", filters.topic);
  if (filters.type) query.set("type", filters.type);
  if (filters.difficulty) query.set("difficulty", filters.difficulty);
  if (filters.outOfDate) query.set("outdated", "1");
  if (filters.archived) query.set("archived", "1");
  if (filters.sort) query.set("sort", filters.sort);
  if (page > 1) query.set("page", String(page));
  const text = query.toString();
  return text ? `/questions?${text}` : "/questions";
}

/** Whether any filter narrows the list (the order doesn't). */
export function hasLibraryFilters(filters: BankFilters): boolean {
  return !!(filters.keyword || filters.topic || filters.type || filters.difficulty || filters.outOfDate || filters.archived);
}
