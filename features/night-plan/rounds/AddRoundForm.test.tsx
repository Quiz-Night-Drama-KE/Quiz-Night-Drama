import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent } from "@/components/ui/dialogs/dialog";
import { AddRoundDialog } from "./AddRoundDialog";
import { AddRoundForm } from "./AddRoundForm";

vi.mock("../actions", () => ({ addRound: vi.fn(async () => ({})) }));

describe("AddRoundForm", () => {
  it("shows the 21-question limit up front, in the field's label", () => {
    render(
      <Dialog open>
        <DialogContent>
          <AddRoundForm nightId="n1" topics={[]} onSaved={vi.fn()} />
        </DialogContent>
      </Dialog>,
    );
    // The limit is in the label itself.
    const count = screen.getByRole("spinbutton", { name: "Number of questions" });
    expect(count).toHaveAttribute("max", "21");
    expect(count).toHaveAccessibleDescription(/Up to 21 questions per round/);
  });

  it("asks before the dialog closes with changes typed in, and leaves notes for AI until AI writes", async () => {
    render(<AddRoundDialog nightId="n1" roundCount={0} topics={[]} />);
    await userEvent.click(screen.getByRole("button", { name: "Add round" }));
    const count = await screen.findByLabelText(/Number of questions/);
    expect(screen.queryByLabelText(/Notes for AI|Anything AI should know/)).not.toBeInTheDocument();
    await userEvent.clear(count);
    await userEvent.type(count, "8");
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("offers the next round as a slot at the end of the list, numbered", async () => {
    render(<AddRoundDialog nightId="n1" roundCount={2} topics={[]} appearance="slot" />);
    await userEvent.click(screen.getByRole("button", { name: "Add round 3" }));
    expect(await screen.findByRole("dialog", { name: "Add round 3" })).toBeInTheDocument();
  });
});
