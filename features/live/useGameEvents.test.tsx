import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameEvents } from "./useGameEvents";

let reportStatus: (status: string) => void = () => undefined;
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => {
    const channel = {
      on: () => channel,
      subscribe: (callback: (status: string) => void) => {
        reportStatus = callback;
        return channel;
      },
      send: vi.fn(async () => "ok"),
    };
    return { channel: () => channel, removeChannel: async () => "ok" };
  },
}));

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
}

beforeEach(() => {
  vi.useFakeTimers();
  setVisibility("visible");
});
afterEach(() => vi.useRealTimers());

describe("useGameEvents", () => {
  it("polls every 4 seconds while realtime is down", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, 4000, 15000));
    act(() => vi.advanceTimersByTime(12_000));
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("polls less often once realtime is connected", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, 4000, 15000));
    act(() => reportStatus("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(12_000));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(4_000));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("doesn't poll while the screen is hidden", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange));
    setVisibility("hidden");
    act(() => vi.advanceTimersByTime(20_000));
    expect(onChange).not.toHaveBeenCalled();
  });
});
