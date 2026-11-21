import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { AddRoundForm } from "./AddRoundForm";

vi.mock("./actions", () => ({ addRound: vi.fn(async () => ({})) }));

describe("AddRoundForm", () => {
  it("shows the 1 to 21 question limit as a hint up front", () => {
    render(
      <Dialog open>
        <DialogContent>
          <AddRoundForm nightId="n1" topics={[]} onSaved={vi.fn()} />
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("spinbutton", { name: "Number of questions" })).toHaveAccessibleDescription(/From 1 to 21\./);
  });
});
