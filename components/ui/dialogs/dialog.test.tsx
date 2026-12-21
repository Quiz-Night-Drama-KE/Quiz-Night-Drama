import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog";

function NewNightDialog() {
  return (
    <Dialog>
      <DialogTrigger>New quiz night</DialogTrigger>
      <DialogContent>
        <DialogTitle>New quiz night</DialogTitle>
        <input aria-label="Venue" />
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens as a labelled dialog", async () => {
    render(<NewNightDialog />);
    await userEvent.click(screen.getByRole("button", { name: "New quiz night" }));

    expect(await screen.findByRole("dialog", { name: "New quiz night" })).toBeInTheDocument();
  });

  it("closes with Escape and returns focus to the trigger", async () => {
    render(<NewNightDialog />);
    const trigger = screen.getByRole("button", { name: "New quiz night" });
    await userEvent.click(trigger);
    await screen.findByRole("dialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("closes with its close button", async () => {
    render(<NewNightDialog />);
    await userEvent.click(screen.getByRole("button", { name: "New quiz night" }));

    await userEvent.click(await screen.findByRole("button", { name: "Close" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
