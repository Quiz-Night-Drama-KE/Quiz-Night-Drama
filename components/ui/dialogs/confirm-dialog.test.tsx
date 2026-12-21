import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import { ConfirmDialog } from "./confirm-dialog";

function renderDialog(onConfirm: () => Promise<{ error?: string } | void>) {
  render(
    <ConfirmDialog
      trigger={<Button>Remove round</Button>}
      title="Remove round 1: Sports?"
      description="This deletes the round and its 3 questions. You can’t undo this."
      confirmLabel="Remove round"
      onConfirm={onConfirm}
    />,
  );
  return userEvent.click(screen.getByRole("button", { name: "Remove round" }));
}

describe("ConfirmDialog", () => {
  it("asks first, with Cancel focused", async () => {
    const onConfirm = vi.fn();
    await renderDialog(onConfirm);

    const dialog = await screen.findByRole("alertdialog", { name: "Remove round 1: Sports?" });
    expect(dialog).toHaveAccessibleDescription("This deletes the round and its 3 questions. You can’t undo this.");
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("runs the action and closes", async () => {
    const onConfirm = vi.fn().mockResolvedValue({});
    await renderDialog(onConfirm);

    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove round" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("stays open and shows the error when the action fails", async () => {
    await renderDialog(vi.fn().mockResolvedValue({ error: "The round couldn’t be removed. Try again." }));

    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove round" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The round couldn’t be removed.");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});

describe("ConfirmDialog with typeToConfirm", () => {
  it("copies the name to paste in, and confirms once it matches", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn(async () => {});
    render(
      <ConfirmDialog
        trigger={<Button>Delete organization</Button>}
        title="Delete Nairobi Quiz Co.?"
        description="Everything is deleted."
        confirmLabel="Delete organization"
        typeToConfirm="Nairobi Quiz Co."
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Delete organization" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Copy “Nairobi Quiz Co.”" }));
    expect(await navigator.clipboard.readText()).toBe("Nairobi Quiz Co.");
    expect(within(dialog).getByText("Copied")).toBeInTheDocument();

    const confirm = within(dialog).getByRole("button", { name: "Delete organization" });
    expect(confirm).toBeDisabled();
    await user.click(within(dialog).getByLabelText(/to confirm/));
    await user.paste("Nairobi Quiz Co.");
    expect(confirm).toBeEnabled();
  });
});
