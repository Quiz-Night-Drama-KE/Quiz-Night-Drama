import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VenueResult } from "./schema";
import type { VenueRow } from "./queries";
import { AddVenueButton, VenueList } from "./VenueList";

const saveVenue = vi.fn<(id: string | null, input: Record<string, string>) => Promise<VenueResult>>();
const archiveVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const restoreVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const deleteVenue = vi.fn<(id: string) => Promise<{ error?: string }>>();
const archiveVenues = vi.fn<(ids: string[]) => Promise<{ error?: string }>>();
const restoreVenues = vi.fn<(ids: string[]) => Promise<{ error?: string }>>();
const refresh = vi.fn();
vi.mock("./actions", () => ({
  saveVenue: (id: string | null, input: Record<string, string>) => saveVenue(id, input),
  archiveVenue: (id: string) => archiveVenue(id),
  restoreVenue: (id: string) => restoreVenue(id),
  deleteVenue: (id: string) => deleteVenue(id),
  archiveVenues: (ids: string[]) => archiveVenues(ids),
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
  it("explains what venues are for when there are none, and still offers Add venue", () => {
    render(<><AddVenueButton /><VenueList venues={[]} /></>);
    expect(screen.getByRole("heading", { name: "No venues yet" })).toBeInTheDocument();
    expect(screen.getByText(/places you run quizzes/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add venue" })).toBeInTheDocument();
  });

  it("lists each venue with its nights played and last night", () => {
    render(
      <VenueList
        venues={[
          venue({ playedCount: 3, nightCount: 4, lastPlayedOn: "2026-10-21" }),
          venue({ id: "v2", name: "Westlands Pub" }),
        ]}
      />,
    );
    const first = screen.getByRole("heading", { name: "Kilimani Taproom" }).closest("li") as HTMLElement;
    expect(first).toHaveTextContent("3 nights played, last on Wednesday 21 October 2026");
    expect(screen.getByRole("heading", { name: "Westlands Pub" }).closest("li")).toHaveTextContent("No nights played here yet");
  });

  it("lists venues in one bordered table like Questions, with a checkbox and a menu per row", () => {
    render(<VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub" })]} />);
    expect(screen.getByRole("list", { name: "Venues" })).toBeInTheDocument();
    expect(screen.getByText("Select all (2)")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select Kilimani Taproom" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions for Westlands Pub" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Show venues as" })).not.toBeInTheDocument();
  });

  it("always offers Delete, disabled with the reason when quiz nights use the venue", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub", nightCount: 1 })]} /></>);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Westlands Pub" }));
    const blocked = await screen.findByRole("menuitem", { name: "Delete" });
    expect(blocked).toHaveAttribute("aria-disabled", "true");
    // A draft night counts too, even though nothing has been played there yet.
    expect(screen.getByText("1 quiz night uses this venue, so it can’t be deleted. Archive it instead to hide it from the venue picker.")).toBeInTheDocument();
  });

  it("archives the selected venues together after one confirmation", async () => {
    archiveVenues.mockResolvedValue({});
    render(<VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub" })]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all venues" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await userEvent.click(within(await screen.findByRole("alertdialog", { name: "Archive 2 venues?" })).getByRole("button", { name: "Archive 2 venues" }));
    await waitFor(() => expect(archiveVenues).toHaveBeenCalledWith(["v1", "v2"]));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("restores selected archived venues", async () => {
    restoreVenues.mockResolvedValue({});
    render(<VenueList venues={[venue({ id: "v2", name: "Old Pub", archivedAt: "2026-11-01T00:00:00Z" })]} />);
    await userEvent.click(screen.getByRole("button", { name: /Archived \(1\)/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Select all archived venues" }));
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    await waitFor(() => expect(restoreVenues).toHaveBeenCalledWith(["v2"]));
  });

  it("adds a venue", async () => {
    render(<><AddVenueButton /><VenueList venues={[]} /></>);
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

  it("archives after confirming", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await chooseAction("Kilimani Taproom", "Archive");
    expect(await screen.findByRole("alertdialog", { name: "Archive Kilimani Taproom?" })).toBeInTheDocument();
    expect(archiveVenue).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Archive venue" }));
    await waitFor(() => expect(archiveVenue).toHaveBeenCalledWith("v1"));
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
