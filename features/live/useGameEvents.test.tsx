import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVITY_THROTTLE_MS, useGameEvents } from "./useGameEvents";

let reportStatus: (status: string) => void = () => undefined;
let handlers: Record<string, () => void> = {};
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => {
    const channel = {
      on: (_type: string, filter: { event: string }, handler: () => void) => {
        handlers[filter.event] = handler;
        return channel;
      },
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
  handlers = {};
  vi.useFakeTimers();
  setVisibility("visible");
});
afterEach(() => vi.useRealTimers());

describe("useGameEvents", () => {
  it("polls every 4 seconds while realtime is down", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, { pollMs: 4000, connectedPollMs: 15000 }));
    act(() => vi.advanceTimersByTime(12_000));
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("polls less often once realtime is connected", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, { pollMs: 4000, connectedPollMs: 15000 }));
    act(() => reportStatus("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(12_000));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(4_000));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("goes back to fast polling when realtime errors or closes", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, { pollMs: 3000, connectedPollMs: 30_000 }));
    act(() => reportStatus("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(27_000));
    expect(onChange).not.toHaveBeenCalled();
    act(() => reportStatus("CHANNEL_ERROR"));
    act(() => vi.advanceTimersByTime(3_000));
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => reportStatus("SUBSCRIBED"));
    act(() => reportStatus("CLOSED"));
    act(() => vi.advanceTimersByTime(6_000));
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it("polls every 30 seconds while connected with the venue screen's settings", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, { pollMs: 3000, connectedPollMs: 30_000 }));
    act(() => reportStatus("SUBSCRIBED"));
    act(() => vi.advanceTimersByTime(27_000));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(3_000));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("doesn't poll while the screen is hidden", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange));
    setVisibility("hidden");
    act(() => vi.advanceTimersByTime(20_000));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reloads at once when the game changes", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange));
    act(() => handlers.changed());
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("ignores team activity unless asked, as phones do", () => {
    renderHook(() => useGameEvents("game-1", vi.fn()));
    expect(handlers.activity).toBeUndefined();
  });

  it("reloads on the first answer, then once for the rest of a burst", () => {
    const onChange = vi.fn();
    renderHook(() => useGameEvents("game-1", onChange, { onActivity: true }));
    act(() => {
      handlers.activity();
      vi.advanceTimersByTime(0);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    act(() => {
      for (let i = 0; i < 20; i++) handlers.activity();
      vi.advanceTimersByTime(ACTIVITY_THROTTLE_MS);
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("never runs two reloads at once; a change mid-reload runs one more after", async () => {
    let finish: () => void = () => undefined;
    const onChange = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    renderHook(() => useGameEvents("game-1", onChange));
    act(() => handlers.changed());
    act(() => handlers.changed());
    act(() => handlers.changed());
    expect(onChange).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
