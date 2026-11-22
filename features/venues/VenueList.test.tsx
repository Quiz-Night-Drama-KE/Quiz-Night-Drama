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
const refresh = vi.fn();
vi.mock("./actions", () => ({
  saveVenue: (id: string | null, input: Record<string, string>) => saveVenue(id, input),
  archiveVenue: (id: string) => archiveVenue(id),
  restoreVenue: (id: string) => restoreVenue(id),
  deleteVenue: (id: string) => deleteVenue(id),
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

  it("shows venues as rows by default, or as cards, keeping the choice", async () => {
    localStorage.clear();
    render(<VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub" })]} />);
    const list = () => screen.getByRole("heading", { name: "Kilimani Taproom" }).closest("ul") as HTMLElement;
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    expect(list().className).not.toMatch(/grid-cols/);
    await userEvent.click(screen.getByRole("button", { name: "Cards" }));
    expect(list().className).toMatch(/grid-cols/);
    // In a card, the actions sit along the bottom edge, below the name.
    const card = screen.getByRole("heading", { name: "Kilimani Taproom" }).closest("li") as HTMLElement;
    expect(card.className).toMatch(/flex-col/);
    expect(localStorage.getItem("view:venues")).toBe("cards");
    localStorage.clear();
  });

  it("always shows Delete, disabled with the reason when quiz nights use the venue", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({}), venue({ id: "v2", name: "Westlands Pub", nightCount: 1 })]} /></>);
    expect(screen.getByRole("button", { name: "Delete Kilimani Taproom" })).toBeEnabled();
    const blocked = screen.getByRole("button", { name: "Delete Westlands Pub" });
    expect(blocked).toBeDisabled();
    // A draft night counts too, even though nothing has been played there yet.
    const reason = "1 quiz night uses this venue, so it can’t be deleted. Archive it instead to hide it from the venue picker.";
    expect(blocked).toHaveAccessibleDescription(reason);
    await userEvent.hover(blocked.parentElement as HTMLElement);
    await waitFor(() => expect(screen.getAllByText(reason)).toHaveLength(2));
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
    await userEvent.click(screen.getByRole("button", { name: "Edit Kilimani Taproom" }));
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
    await userEvent.click(screen.getByRole("button", { name: "Edit Kilimani Taproom" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/Name/), " East");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("archives after confirming", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await userEvent.click(screen.getByRole("button", { name: "Archive Kilimani Taproom" }));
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
    await userEvent.click(screen.getByRole("button", { name: "Restore Old Pub" }));
    await waitFor(() => expect(restoreVenue).toHaveBeenCalledWith("v2"));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("deletes an unused venue after confirming", async () => {
    render(<><AddVenueButton /><VenueList venues={[venue({})]} /></>);
    await userEvent.click(screen.getByRole("button", { name: "Delete Kilimani Taproom" }));
    await userEvent.click(await screen.findByRole("button", { name: "Delete venue" }));
    await waitFor(() => expect(deleteVenue).toHaveBeenCalledWith("v1"));
  });
});
