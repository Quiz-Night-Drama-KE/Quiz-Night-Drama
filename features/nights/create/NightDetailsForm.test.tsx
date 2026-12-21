import { render, screen, waitFor } from "@testing-library/react";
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
    renderForm({ initialValues: { venue: "Old Pub", night_date: "2026-01-02", title: "Old quiz", question_seconds: "30", final_bonus: "" } });

    expect(screen.getByRole("combobox", { name: /Venue/ })).toHaveValue("Old Pub");
    expect(document.querySelector<HTMLInputElement>('input[name="venue"]')?.value).toBe("Old Pub");
  });
});

describe("NightDetailsForm seconds per question", () => {
  it("starts at 30 seconds for a new night and sends what the host sets", async () => {
    const action = vi.fn(async () => ({ savedCount: 1 }));
    renderForm({ action });
    const seconds = screen.getByLabelText(/Seconds per question/);
    expect(seconds).toHaveValue(30);
    await userEvent.clear(seconds);
    await userEvent.type(seconds, "45");
    await userEvent.click(screen.getByRole("button", { name: /Create|Save/ }));
    await waitFor(() => expect(action).toHaveBeenCalled());
    expect((action.mock.calls[0] as unknown[])[1]).toBeInstanceOf(FormData);
    expect(((action.mock.calls[0] as unknown[])[1] as FormData).get("question_seconds")).toBe("45");
  });

  it("sends double points only when the host ticks it", async () => {
    renderForm();
    const hidden = () => document.querySelector<HTMLInputElement>('input[name="final_bonus"]')?.value;
    expect(hidden()).toBe("");
    await userEvent.click(screen.getByRole("checkbox", { name: "Double points on the last question" }));
    expect(hidden()).toBe("on");
  });
});
