import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FitToScreen } from "./FitToScreen";

function measure({ room, content }: { room: number; content: number }) {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(room);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    const zoom = Number((this.firstElementChild as HTMLElement | null)?.style.zoom || 1);
    return content * zoom;
  });
}

describe("FitToScreen", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shrinks a long question until all of it shows, without scrolling", () => {
    measure({ room: 900, content: 1000 });
    render(<FitToScreen contentKey="1"><p>Question</p></FitToScreen>);
    expect(Number(screen.getByText("Question").parentElement!.style.zoom)).toBeLessThanOrEqual(0.9);
    expect(screen.getByRole("main")).not.toHaveAttribute("tabindex");
  });

  it("can be scrolled, by keyboard too, when the content is too long to shrink", () => {
    measure({ room: 500, content: 2000 });
    render(<FitToScreen contentKey="1"><p>Question</p></FitToScreen>);
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("main")).toHaveClass("overflow-y-auto");
  });

  it("goes back to the top for the next question", () => {
    const { rerender } = render(<FitToScreen contentKey="1"><p>One</p></FitToScreen>);
    screen.getByRole("main").scrollTop = 200;
    rerender(<FitToScreen contentKey="2"><p>Two</p></FitToScreen>);
    expect(screen.getByRole("main").scrollTop).toBe(0);
  });
});
