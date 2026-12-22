import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VenueResult } from "./schema";
import type { VenueRow } from "./queries";
import { AddVenueButton, VenueHeaderActions, VenueList } from "./VenueList";

const saveVenue = vi.fn<(id: string | null, input: Record<string, string>) => Promise<VenueResult>>();
const archiveVenues = vi.fn<(ids: string[]) => Promise<{ error?: string }>>();
const archiveVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const restoreVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const deleteVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const deleteVenues = vi.fn<(ids: string[]) => Promise<{ error?: string }>>();
const restoreVenues = vi.fn<(ids: string[]) => Promise<{ error?: string }>>();
const refresh = vi.fn();
vi.mock("./actions", () => ({
  saveVenue: (id: string | null, input: Record<string, string>) => saveVenue(id, input),
  archiveVenue: (id: string) => archiveVenue(id),
  archiveVenues: (ids: string[]) => archiveVenues(ids),
  restoreVenue: (id: string) => restoreVenue(id),
  deleteVenue: (id: string) => deleteVenue(id),
  deleteVenues: (ids: string[]) => deleteVenues(ids),
  restoreVenues: (ids: string[]) => restoreVenues(ids),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const venue = (overrides: Partial<VenueRow>): VenueRow => ({
  id: "v1",
  name: "Kilimani Taproom",
  archivedAt: null,
  nightCount: 0,
  playedCount: 0,
  lastPlayedOn: null,
  plannedCount: 0,
  isLive: false,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  saveVenue.mockResolvedValue({});
  archiveVenue.mockResolvedValue({});
  restoreVenue.mockResolvedValue({});
  deleteVenue.mockResolvedValue({});
});

/** Opens a venue's ⋯ menu and picks an item. */
async function chooseAction(name: string, item: string) {
  await userEvent.click(screen.getByRole("button", { name: `Actions for ${name}` }));
  await userEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("VenueList", () => {
  it("explains what venues are for when there are none, with its own Add venue and the setup step", () => {
    render(<VenueList venues={[]} />);
    expect(screen.getByRole("heading", { name: "No venues yet" })).toBeInTheDocument();
    expect(screen.getByText(/questions don’t repeat there/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add venue" })).toHaveLength(1);
    expect(screen.getByText("Setup step 1 of 4")).toBeInTheDocument();
  });

  it("with only archived venues, points to Restore and leaves Add venue to the header", () => {
    render(<VenueList venues={[venue({ archivedAt: "2026-12-01" })]} />);
    expect(screen.getByRole("heading", { name: "No active venues" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add venue" })).not.toBeInTheDocument();
  });

  it("lists each venue with its last played night, nights planned and a played count", () => {
    render(
      <VenueList
        venues={[
          venue({ playedCount: 3, nightCount: 4, plannedCount: 1, lastPlayedOn: "2026-10-21" }),
          venue({ id: "v2", name: "Westlands Pub", nightCount: 2, plannedCount: 2 }),
          venue({ id: "v3", name: "Rooftop Bar" }),
        ]}
      />,
    );
    const first = screen.getByRole("heading", { name: "Kilimani Taproom" }).closest("li") as HTMLElement;
    expect(first).toHaveTextContent("Last played Wednesday 21 October 2026, 1 night planned");
    expect(first).toHaveTextContent("3played");
    expect(screen.getByRole("heading", { name: "Westlands Pub" }).closest("li")).toHaveTextContent("2 nights planned");
    // Nothing yet: the 0 played says it all, so there's no second line.
    expect(screen.getByRole("heading", { name: "Rooftop Bar" }).closest("li")).toHaveTextContent(/^Rooftop Bar0played$/);
  });

  it("lists venues in one bordered table, with a checkbox and a menu per row, and no List / Cards switch", () => {
    render(<><VenueHeaderActions /><VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub" })]} /></>);
    expect(screen.getByRole("list", { name: "Venues" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select Kilimani Taproom" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for Westlands Pub" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Show venues as" })).not.toBeInTheDocument();
  });

  it("shows Select all only for six venues or more, or once one is ticked", async () => {
    const { unmount } = render(<VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub" })]} />);
    expect(screen.queryByRole("checkbox", { name: "Select all venues" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Kilimani Taproom" }));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    unmount();
    render(<VenueList venues={Array.from({ length: 6 }, (_, index) => venue({ id: `v${index}`, name: `Venue ${index}` }))} />);
    expect(screen.getByText("Select all (6)")).toBeInTheDocument();
  });

  it("opens Edit from the venue's name", async () => {
    render(<VenueList venues={[venue({})]} />);
    await userEvent.click(screen.getByRole("button", { name: "Kilimani Taproom" }));
    expect(await screen.findByRole("dialog", { name: "Edit Kilimani Taproom" })).toBeInTheDocument();
  });

  it("offers Archive instead of Delete when quiz nights use the venue, drafts included", async () => {
    render(<VenueList venues={[venue({ nightCount: 1, plannedCount: 1 })]} />);
    await chooseAction("Kilimani Taproom", "Archive");
    await waitFor(() => expect(archiveVenue).toHaveBeenCalledWith("v1"));
    await userEvent.click(screen.getByRole("button", { name: "Actions for Kilimani Taproom" }));
    expect((await screen.findAllByRole("menuitem")).map((item) => item.textContent)).toEqual(["Edit", "Archive"]);
  });

  it("offers Edit and Delete for an unused venue", async () => {
    render(<VenueList venues={[venue({})]} />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Kilimani Taproom" }));
    const items = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
    expect(items).toEqual(["Edit", "Delete"]);
  });

  it("marks a venue with a live night and offers no Edit, Archive or Delete, saying why", async () => {
    render(<VenueList venues={[venue({ nightCount: 1, isLive: true })]} />);
    expect(screen.getByText("Live now")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Kilimani Taproom" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Kilimani Taproom" }));
    expect(await screen.findByText(/can’t be edited or archived until the night ends/)).toBeInTheDocument();
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
  });

  it("archives the selected venues that nights use, leaving out a live one", async () => {
    archiveVenues.mockResolvedValue({});
    render(<VenueList venues={[venue({ nightCount: 2 }), venue({ id: "v2", name: "Westlands Pub", nightCount: 1, isLive: true })]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Kilimani Taproom" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all venues" }));
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await waitFor(() => expect(archiveVenues).toHaveBeenCalledWith(["v1"]));
  });

  it("explains what archived venues are", async () => {
    render(<VenueList venues={[venue({ archivedAt: "2026-11-01T00:00:00Z", nightCount: 1 })]} />);
    await userEvent.click(screen.getByRole("button", { name: /Archived \(1\)/ }));
    expect(await screen.findByText(/Hidden when you plan a night/)).toBeInTheDocument();
  });

  it("deletes the selected venues together after one confirmation, saying which stay", async () => {
    deleteVenues.mockResolvedValue({});
    render(<VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub", nightCount: 2 })]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select Kilimani Taproom" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all venues" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete 2 venues?" });
    expect(dialog).toHaveTextContent("1 venue is used by quiz nights");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete 2 venues" }));
    await waitFor(() => expect(deleteVenues).toHaveBeenCalledWith(["v1", "v2"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("restores selected archived venues", async () => {
    restoreVenues.mockResolvedValue({});
    render(<VenueList venues={[venue({ id: "v2", name: "Old Pub", archivedAt: "2026-11-01T00:00:00Z" })]} />);
    await userEvent.click(screen.getByRole("button", { name: /Archived \(1\)/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Select Old Pub" }));
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    await waitFor(() => expect(restoreVenues).toHaveBeenCalledWith(["v2"]));
  });

  it("adds a venue", async () => {
    render(<VenueList venues={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "Add venue" }));
    const dialog = await screen.findByRole("dialog", { name: "Add a venue" });
    await userEvent.type(within(dialog).getByLabelText(/Name/), "Rooftop Bar");
    await userEvent.click(within(dialog).getByRole("button", { name: "Add venue" }));

    await waitFor(() =>
      expect(saveVenue).toHaveBeenCalledWith(null, { name: "Rooftop Bar" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("edits a venue with its values filled in, and shows the unique-name error", async () => {
    saveVenue.mockResolvedValue({ errors: { name: "You already have a venue called “Westlands Pub”." } });
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await chooseAction("Kilimani Taproom", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit Kilimani Taproom" });
    expect(within(dialog).getByLabelText(/Name/)).toHaveValue("Kilimani Taproom");

    await userEvent.clear(within(dialog).getByLabelText(/Name/));
    await userEvent.type(within(dialog).getByLabelText(/Name/), "Westlands Pub");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save venue" }));

    expect(await within(dialog).findByText("You already have a venue called “Westlands Pub”.")).toBeInTheDocument();
    expect(saveVenue).toHaveBeenCalledWith("v1", expect.objectContaining({ name: "Westlands Pub" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("asks before discarding an edit", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await chooseAction("Kilimani Taproom", "Edit");
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/Name/), " East");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps archived venues in a collapsed section and restores them", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({}), venue({ id: "v2", name: "Old Pub", archivedAt: "2026-11-01T00:00:00Z" })]} /></>);
    expect(screen.queryByText("Old Pub")).not.toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Archived \(1\)/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);
    expect(await screen.findByText("Old Pub")).toBeInTheDocument();
    await chooseAction("Old Pub", "Restore");
    await waitFor(() => expect(restoreVenue).toHaveBeenCalledWith("v2"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("deletes an unused venue after confirming", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await chooseAction("Kilimani Taproom", "Delete");
    await userEvent.click(await screen.findByRole("button", { name: "Delete venue" }));
    await waitFor(() => expect(deleteVenue).toHaveBeenCalledWith("v1"));
  });
});
