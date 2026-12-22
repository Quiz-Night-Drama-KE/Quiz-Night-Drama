import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialogs/dialog";
import { NightDetailsForm } from "./NightDetailsForm";

const venues = [
  { name: "Kilimani Taproom" },
  { name: "Westlands Pub" },
];
const action = vi.fn(async () => ({}));
function renderForm(extra: Partial<React.ComponentProps<typeof NightDetailsForm>> = {}) {
  return render(
    <Dialog open>
      <DialogContent>
        <DialogTitle>Night</DialogTitle>
        <NightDetailsForm {...props} {...extra} />
      </DialogContent>
    </Dialog>,
  );
}
const props = { action, venues, submitLabel: "Save", pendingLabel: "Saving…", onSaved: () => {} };

describe("NightDetailsForm venue picking", () => {
  it("offers the saved venues", async () => {
    renderForm();
    await userEvent.type(screen.getByRole("combobox", { name: /Venue/ }), "a");

    expect(await screen.findByRole("option", { name: "Kilimani Taproom" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Westlands Pub" })).toBeInTheDocument();
  });

  it("picks a saved venue", async () => {
    renderForm();
    await userEvent.type(screen.getByRole("combobox", { name: /Venue/ }), "west");
    await userEvent.click(await screen.findByRole("option", { name: "Westlands Pub" }));

    expect(screen.getByRole("combobox", { name: /Venue/ })).toHaveValue("Westlands Pub");
    expect(document.querySelector<HTMLInputElement>('input[name="venue"]')?.value).toBe("Westlands Pub");
  });

  it("adds a new venue by typing it", async () => {
    renderForm();
    await userEvent.type(screen.getByRole("combobox", { name: /Venue/ }), "Rooftop Bar");
    await userEvent.click(await screen.findByRole("option", { name: "Add new venue “Rooftop Bar”" }));

    expect(document.querySelector<HTMLInputElement>('input[name="venue"]')?.value).toBe("Rooftop Bar");
  });

  it("still shows an old night's venue that isn't in the saved list", () => {
    renderForm({ initialValues: { venue: "Old Pub", night_date: "2026-01-02", title: "Old quiz" } });

    expect(screen.getByRole("combobox", { name: /Venue/ })).toHaveValue("Old Pub");
    expect(document.querySelector<HTMLInputElement>('input[name="venue"]')?.value).toBe("Old Pub");
  });
});

describe("NightDetailsForm fields", () => {
  it("has no seconds per question or double points: those come later, when going live", () => {
    renderForm();
    expect(screen.queryByLabelText(/Seconds per question/)).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Double points/ })).not.toBeInTheDocument();
  });
});
