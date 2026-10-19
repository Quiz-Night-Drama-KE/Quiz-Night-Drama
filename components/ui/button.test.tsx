import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("is a real button that responds to clicks and the keyboard", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Make live</Button>);
    const button = screen.getByRole("button", { name: "Make live" });

    await userEvent.click(button);
    button.focus();
    await userEvent.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("doesn't respond when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Make live
      </Button>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Make live" }));

    expect(screen.getByRole("button", { name: "Make live" })).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
