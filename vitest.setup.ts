import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, type MockInstance, vi } from "vitest";

afterEach(() => cleanup());

let consoleError: MockInstance<typeof console.error>;
beforeEach(() => {
  consoleError = vi.spyOn(console, "error");
});
afterEach(() => {
  const calls = consoleError.mock.calls.map((args) => args.map((arg) => String(arg)).join(" "));
  consoleError.mockRestore();
  expect(calls, "console.error was called").toEqual([]);
});
