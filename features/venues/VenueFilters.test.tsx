import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { VenueRow } from "./queries";
import { filterVenues, NO_VENUE_FILTERS } from "./VenueFilters";
import { VenueList } from "./VenueList";

vi.mock("./actions", () => ({ deleteVenue: vi.fn(), deleteVenues: vi.fn(), saveVenue: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const venue = (id: string, name: string, overrides: Partial<VenueRow> = {}): VenueRow => ({
  id,
  name,
  nightCount: 0,
  playedCount: 0,
  lastPlayedOn: null,
  plannedCount: 0,
  isLive: false,
  ...overrides,
});

const venues = [
  venue("1", "Rooftop Bar"),
  venue("2", "The Junction", { nightCount: 5, playedCount: 5, lastPlayedOn: "2026-10-01" }),
  venue("3", "Artcaffe Kilimani", { nightCount: 3, playedCount: 2, lastPlayedOn: "2026-12-01", plannedCount: 1 }),
];
const names = (list: VenueRow[]) => list.map((item) => item.name);

describe("filterVenues", () => {
  it("keeps the newest-first order by default and searches by name, ignoring case", () => {
    expect(names(filterVenues(venues, NO_VENUE_FILTERS))).toEqual(["Rooftop Bar", "The Junction", "Artcaffe Kilimani"]);
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, query: " junc" }))).toEqual(["The Junction"]);
  });

  it("filters by what's happened there", () => {
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, activity: "played" }))).toEqual(["The Junction", "Artcaffe Kilimani"]);
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, activity: "planned" }))).toEqual(["Artcaffe Kilimani"]);
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, activity: "unused" }))).toEqual(["Rooftop Bar"]);
  });

  it("sorts by most played, most recently played or name", () => {
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, sort: "most-played" }))[0]).toBe("The Junction");
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, sort: "recent" }))[0]).toBe("Artcaffe Kilimani");
    expect(names(filterVenues(venues, { ...NO_VENUE_FILTERS, sort: "name" }))).toEqual(["Artcaffe Kilimani", "Rooftop Bar", "The Junction"]);
  });
});

describe("VenueList search and pages", () => {
  const many = Array.from({ length: 12 }, (_, index) => venue(`v${index}`, `Venue ${index + 1}`));

  it("shows ten venues a page, and searching narrows the list", async () => {
    render(<VenueList venues={many} />);
    expect(screen.getAllByRole("checkbox", { name: /^Select Venue/ })).toHaveLength(10);
    expect(screen.getByText(/1–10 of 12/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Search by name"), "Venue 12");
    expect(screen.getAllByRole("checkbox", { name: /^Select Venue/ })).toHaveLength(1);
    await userEvent.clear(screen.getByLabelText("Search by name"));
    await userEvent.type(screen.getByLabelText("Search by name"), "nowhere");
    expect(screen.getByText(/No venues match/)).toBeInTheDocument();
  });

  it("keeps search in view and puts Show and Sort behind one Filters button", async () => {
    render(<VenueList venues={many} />);
    expect(screen.queryByLabelText("Show")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Filters/ }));
    expect(await screen.findByLabelText("Show")).toBeInTheDocument();
    expect(screen.getByLabelText("Sort")).toBeInTheDocument();
  });

  it("leaves search out for a short list", () => {
    render(<VenueList venues={venues} />);
    expect(screen.queryByLabelText("Search by name")).not.toBeInTheDocument();
  });
});
