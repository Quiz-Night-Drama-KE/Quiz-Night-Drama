import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextQuizDate } from "@/lib/nights/dates";
import { defaultNightTitle } from "@/lib/nights/title";
import { NewNightDialog } from "./NewNightDialog";
import type { NewNightState } from "../schema";

const createNight = vi.fn<(previous: NewNightState, formData: FormData) => Promise<NewNightState>>();
vi.mock("../actions", () => ({ createNight: (previous: NewNightState, formData: FormData) => createNight(previous, formData) }));

async function openDialog() {
  await userEvent.click(screen.getAllByRole("button", { name: "New quiz night" })[0]);
  return screen.findByRole("dialog", { name: "New quiz night" });
}

/** Types a venue into the combobox and confirms it, as a host would. */
async function chooseVenue(name: string) {
  const input = screen.getByRole("combobox", { name: /Venue/ });
  await userEvent.clear(input);
  await userEvent.type(input, name);
  await userEvent.click(await screen.findByRole("option", { name: `Add new venue “${name}”` }));
}

/** Picks the 28th of the month the calendar opens on. */
async function pickThe28th(): Promise<string> {
  await userEvent.click(screen.getByRole("button", { name: /Date/ }));
  const calendar = await screen.findByRole("grid");
  const day = within(calendar).getAllByRole("button").find((button) => button.textContent === "28" && !button.closest("[data-outside]"))!;
  await userEvent.click(day);
  return `${nextQuizDate().slice(0, 7)}-28`;
}

describe("NewNightDialog", () => {
  beforeEach(() => createNight.mockReset());

  it("is one header button; the phone's floating button is the Create menu's", () => {
    const { container } = render(<NewNightDialog venues={[]} />);
    expect(screen.getAllByRole("button", { name: "New quiz night" })).toHaveLength(1);
    expect(container.querySelector("[data-slot=primary-fab]")).toBeNull();
  });

  it("fills the title from the venue and date until the host types their own", async () => {
    render(<NewNightDialog venues={[{ name: "Kilimani Taproom" }]} />);
    await openDialog();

    await userEvent.type(screen.getByRole("combobox", { name: /Venue/ }), "Kilim");
    await userEvent.click(await screen.findByRole("option", { name: /^Kilimani Taproom/ }));
    const date = await pickThe28th();
    expect(screen.getByLabelText(/Title/)).toHaveValue(defaultNightTitle("Kilimani Taproom", date));

    await userEvent.clear(screen.getByLabelText(/Title/));
    await userEvent.type(screen.getByLabelText(/Title/), "Friday trivia #42");
    await chooseVenue("Westlands Pub");
    expect(screen.getByLabelText(/Title/)).toHaveValue("Friday trivia #42");
  });

  it("shows the duplicate venue and date message from the server", async () => {
    createNight.mockResolvedValue({ errors: { form: "There’s already a quiz at Kilimani Taproom on 21 Oct 2026. Pick another date or venue." } });
    render(<NewNightDialog venues={[]} />);
    await openDialog();
    await chooseVenue("Kilimani Taproom");

    await userEvent.click(screen.getByRole("button", { name: "Create quiz night" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("There’s already a quiz at Kilimani Taproom");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("sends the venue and date, and closes after saving", async () => {
    createNight.mockResolvedValue({ savedCount: 1 });
    render(<NewNightDialog venues={[]} />);
    await openDialog();
    await chooseVenue("Kilimani Taproom");
    const date = await pickThe28th();

    await userEvent.click(screen.getByRole("button", { name: "Create quiz night" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(createNight.mock.calls[0][1].get("venue")).toBe("Kilimani Taproom");
    expect(createNight.mock.calls[0][1].get("night_date")).toBe(date);
  });

  it("closes straight away untouched, but asks before discarding a typed title", async () => {
    render(<NewNightDialog venues={[]} />);
    await openDialog();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await openDialog();
    await userEvent.type(screen.getByLabelText(/Title/), " extra");
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("dialog", { name: "New quiz night" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Title/)).toHaveDisplayValue(/ extra$/);

    // Cancel is a deliberate choice: it discards without asking.
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
