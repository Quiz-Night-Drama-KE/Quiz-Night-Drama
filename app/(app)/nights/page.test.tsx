import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/features/nights/queries", () => ({ listDraftNights: vi.fn(), listPastNights: vi.fn(), listPastNightYears: vi.fn(async () => []), listVenues: vi.fn() }));
vi.mock("@/features/live/queries", () => ({ runningGameTitle: vi.fn(async () => null) }));
vi.mock("@/features/nights/create/NewNightDialog", () => ({ NewNightDialog: () => <button type="button">New quiz night</button> }));
vi.mock("@/features/venues/VenueList", () => ({ AddVenueButton: () => <button type="button">Add venue</button> }));
vi.mock("@/features/nights/list/QuizNightBrowser", () => ({ QuizNightBrowser: () => <p>Nights list</p> }));

const { listDraftNights, listPastNights, listVenues } = await import("@/features/nights/queries");
const NightsPage = (await import("./page")).default;

const night = { id: "d1", title: "Friday", venue: "Kilimani", night_date: "2026-12-04", status: "draft" };

/** Renders the page, running its async server component inside Suspense. */
async function renderPage() {
  const suspense = NightsPage({ searchParams: Promise.resolve({}) }) as ReactElement<{ children: ReactElement & { type: (props: unknown) => Promise<ReactElement> } }>;
  expect(suspense.type).toBe(Suspense);
  const inner = suspense.props.children;
  render(await inner.type(inner.props));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listPastNights).mockResolvedValue({ items: [], total: 0, page: 1, pageCount: 1 });
});

describe("Nights page", () => {
  it("keeps New quiz night in the header once there are nights", async () => {
    vi.mocked(listDraftNights).mockResolvedValue([night] as never);
    vi.mocked(listVenues).mockResolvedValue([{ id: "v1", name: "Kilimani" }] as never);
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Nights" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "New quiz night" })).toHaveLength(1);
  });

  it("offers Add venue in the header when there are nights but no venues", async () => {
    vi.mocked(listDraftNights).mockResolvedValue([night] as never);
    vi.mocked(listVenues).mockResolvedValue([]);
    await renderPage();
    expect(screen.getByRole("button", { name: "Add venue" })).toBeInTheDocument();
  });

  it("leaves the header empty when the empty state has the only button", async () => {
    vi.mocked(listDraftNights).mockResolvedValue([]);
    vi.mocked(listVenues).mockResolvedValue([{ id: "v1", name: "Kilimani" }] as never);
    await renderPage();
    expect(screen.getByRole("heading", { name: "No quiz nights yet" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "New quiz night" })).toHaveLength(1);
  });
});
