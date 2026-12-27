import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Confetti } from "./Confetti";

const confetti = Object.assign(vi.fn(), {
  reset: vi.fn(() => {
    throw new TypeError("Cannot read properties of null (reading 'clearRect')");
  }),
});
vi.mock("canvas-confetti", () => ({ default: confetti }));

describe("Confetti", () => {
  it("leaves quietly when the canvas can't be cleared", async () => {
    const { unmount } = render(<Confetti />);
    await waitFor(() => expect(confetti).toHaveBeenCalled());
    expect(() => unmount()).not.toThrow();
    expect(confetti.reset).toHaveBeenCalled();
  });
});
