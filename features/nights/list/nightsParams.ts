import type { DateRange } from "@/components/ui/dates/date-range-picker";

type RawParams = Record<string, string | string[] | undefined>;

export type NightFilterState = { query: string; venue?: string; dates: DateRange };

/** The venue filter's value for nights with no venue (imports often have none). */
export const NO_VENUE = "__none";

export const NO_NIGHT_FILTERS: NightFilterState = { query: "", dates: {} };

/** Past nights shown per page. */
export const PAST_PAGE_SIZE = 10;

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);
const isoDate = (value: string | undefined) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined);

/** The Nights page's search, filters and page of past nights from its address. Anything unreadable is ignored. */
export function parseNightsParams(params: RawParams): { filters: NightFilterState; page: number; isPastTab: boolean } {
  const page = Number.parseInt(first(params.page) ?? "1", 10);
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  return {
    filters: {
      query: (first(params.q) ?? "").slice(0, 100),
      venue: first(params.venue)?.slice(0, 200) || undefined,
      dates: { from: isoDate(first(params.from)), to: isoDate(first(params.to)) },
    },
    page: safePage,
    isPastTab: safePage > 1 || first(params.tab) === "past",
  };
}

/** The address of a filtered page of past nights; defaults are left out so the URL stays short. */
export function nightsHref(filters: NightFilterState, page = 1): string {
  const query = new URLSearchParams();
  if (filters.query.trim()) query.set("q", filters.query.trim());
  if (filters.venue) query.set("venue", filters.venue);
  if (filters.dates.from) query.set("from", filters.dates.from);
  if (filters.dates.to) query.set("to", filters.dates.to);
  if (page > 1) query.set("page", String(page));
  const text = query.toString();
  return text ? `/nights?${text}` : "/nights";
}
