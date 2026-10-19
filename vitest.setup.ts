import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, type MockInstance, vi } from "vitest";

// Testing Library only cleans up on its own when Vitest globals are on; they're off here.
afterEach(() => cleanup());

// React and Base UI report misuse (missing keys, a <button> render without nativeButton,
// missing context) through console.error. Treat it as a failure so it can't slip through.
let consoleError: MockInstance<typeof console.error>;
beforeEach(() => {
  consoleError = vi.spyOn(console, "error");
});
afterEach(() => {
  const calls = consoleError.mock.calls.map((args) => args.map((arg) => String(arg)).join(" "));
  consoleError.mockRestore();
  expect(calls, "console.error was called").toEqual([]);
});
