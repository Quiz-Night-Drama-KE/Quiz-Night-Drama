import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomCursor } from "./CustomCursor";

/** Answers matchMedia for a device: whether its main pointer is fine, and whether it has a touch screen. */
function stubDevice({ fine, touch }: { fine: boolean; touch: boolean }) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("any-pointer: coarse") ? touch : fine,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }));
}

function dotAfterMove(pointerType: string) {
  const { container } = render(<CustomCursor />);
  const move = new MouseEvent("pointermove", { clientX: 40, clientY: 40, bubbles: true });
  Object.defineProperty(move, "pointerType", { value: pointerType });
  fireEvent(window, move);
  return container.firstElementChild as HTMLElement;
}

describe("CustomCursor", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("follows a mouse on a computer", () => {
    stubDevice({ fine: true, touch: false });
    expect(dotAfterMove("mouse").style.display).toBe("block");
  });

  it.each([
    ["a phone", { fine: false, touch: true }, "touch"],
    ["a tablet with a stylus", { fine: true, touch: true }, "pen"],
    ["a tablet with a trackpad", { fine: true, touch: true }, "mouse"],
    ["a touch on a device that hides its touch screen", { fine: true, touch: false }, "touch"],
  ])("never shows for %s", (_name, device, pointerType) => {
    stubDevice(device);
    expect(dotAfterMove(pointerType).style.display).toBe("");
  });
});
