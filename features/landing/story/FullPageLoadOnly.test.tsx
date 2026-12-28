import { act, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FullPageLoadOnly } from "./FullPageLoadOnly";

const KEY = "test-splash";
const splash = (
  <FullPageLoadOnly storageKey={KEY}>
    <div>Splash</div>
    <script dangerouslySetInnerHTML={{ __html: "" }} />
  </FullPageLoadOnly>
);

describe("FullPageLoadOnly", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("keeps the splash from the server's HTML after React takes over", async () => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(splash);
    const root = await act(async () => hydrateRoot(container, splash));
    expect(container).toHaveTextContent("Splash");
    await act(async () => root.unmount());
  });

  it("shows nothing and logs no script error when arriving by a link, and counts as seen", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(splash);
    expect(container).toBeEmptyDOMElement();
    expect(consoleError).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(KEY)).toBe("1");
  });
});
