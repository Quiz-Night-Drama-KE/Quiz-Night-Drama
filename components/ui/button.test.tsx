import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("is a real button that responds to clicks and the keyboard", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go live</Button>);
    const button = screen.getByRole("button", { name: "Go live" });

    await userEvent.click(button);
    button.focus();
    await userEvent.keyboard("{Enter}");

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("doesn't respond when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go live
      </Button>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Go live" }));

    expect(screen.getByRole("button", { name: "Go live" })).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps small buttons at least 40px tall with a mouse and 44px on touch screens", () => {
    render(
      <>
        <Button size="sm">Edit</Button>
        <Button size="icon-sm" aria-label="Actions" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Edit" })).toHaveClass("min-h-10", "pointer-coarse:min-h-11");
    expect(screen.getByRole("button", { name: "Actions" })).toHaveClass("size-10", "pointer-coarse:size-11");
  });
});
