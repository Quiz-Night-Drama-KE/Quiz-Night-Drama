import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captchaToken } from "./captchaToken";

async function loadCaptcha() {
  vi.resetModules();
  return (await import("./Captcha")).Captcha;
}

describe("Captcha", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    delete window.turnstile;
    document.head.querySelectorAll("script[src*='turnstile']").forEach((script) => script.remove());
  });

  it("renders nothing and loads no script without a site key (local development and tests)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    const Captcha = await loadCaptcha();
    const { container } = render(<Captcha resetOn={{}} />);
    expect(container).toBeEmptyDOMElement();
    expect(document.head.querySelector("script[src*='turnstile']")).toBeNull();
  });

  describe("with a site key", () => {
    const api = { render: vi.fn<(container: HTMLElement, options: unknown) => string>(() => "widget-1"), reset: vi.fn(), remove: vi.fn() };

    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
      Object.values(api).forEach((mock) => mock.mockClear());
    });

    async function renderLoaded(resetOn: unknown) {
      const Captcha = await loadCaptcha();
      const view = render(<Captcha resetOn={resetOn} />);
      const script = document.head.querySelector<HTMLScriptElement>("script[src*='turnstile']")!;
      expect(script.src).toBe("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit");
      window.turnstile = api;
      script.onload?.(new Event("load"));
      await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
      return { ...view, Captcha };
    }

    it("renders the widget with the site key once the script loads", async () => {
      await renderLoaded({});
      expect(api.render).toHaveBeenCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ sitekey: "site-key", theme: "light" }));
    });

    it("stays light on a computer in dark mode, because the app has no dark mode", async () => {
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      await renderLoaded({});
      expect(api.render).toHaveBeenCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ sitekey: "site-key", theme: "light" }));
    });

    it("resets the widget after each result, because a token works only once", async () => {
      const { rerender, Captcha } = await renderLoaded({});
      api.reset.mockClear();
      rerender(<Captcha resetOn={{ errors: { form: "Wrong password" } }} />);
      expect(api.reset).toHaveBeenCalledWith("widget-1");
    });

    it("starts a fresh check when the check fails in the browser, e.g. Login pressed mid-check", async () => {
      await renderLoaded({});
      const { "error-callback": onError } = api.render.mock.calls[0][1] as { "error-callback": (code: string) => boolean };
      api.reset.mockClear();
      expect(onError("300030")).toBe(true);
      expect(onError("600010")).toBe(true);
      expect(api.reset).toHaveBeenCalledTimes(2);
      expect(api.reset).toHaveBeenCalledWith("widget-1");
    });

    it("leaves setup errors like 110200 to Turnstile instead of retrying forever", async () => {
      await renderLoaded({});
      const { "error-callback": onError } = api.render.mock.calls[0][1] as { "error-callback": (code: string) => boolean };
      api.reset.mockClear();
      expect(onError("110200")).toBe(false);
      expect(api.reset).not.toHaveBeenCalled();
    });

    it("says so and offers Try again when the check fails in a way it can't retry by itself", async () => {
      await renderLoaded({});
      const { "error-callback": onError } = api.render.mock.calls[0][1] as { "error-callback": (code: string) => boolean };
      act(() => {
        onError("110200");
      });
      expect(await screen.findByRole("alert")).toHaveTextContent("We couldn’t check you’re human.");
      api.reset.mockClear();
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(api.reset).toHaveBeenCalledWith("widget-1");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("stays out of sight unless Cloudflare needs the person to tick a box, and fills the width it has", async () => {
      const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(360);
      await renderLoaded({});
      expect(api.render).toHaveBeenCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ appearance: "interaction-only", size: "flexible" }));
      width.mockRestore();
    });

    it("swaps the box size when the card crosses 300px, like a phone turning or a window resizing", async () => {
      let resized = () => {};
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            resized = callback;
          }
          observe() {}
          disconnect() {}
        },
      );
      let width = 360;
      const widthSpy = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
      await renderLoaded({});
      expect(api.render).toHaveBeenLastCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ size: "flexible" }));
      width = 280;
      act(() => resized());
      await vi.waitFor(() => expect(api.render).toHaveBeenLastCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ size: "compact" })));
      expect(api.remove).toHaveBeenCalledWith("widget-1");
      widthSpy.mockRestore();
      vi.unstubAllGlobals();
    });

    it("uses the compact box when the card is narrower than the flexible box's 300px", async () => {
      const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(260);
      await renderLoaded({});
      expect(api.render).toHaveBeenCalledWith(expect.any(HTMLDivElement), expect.objectContaining({ size: "compact" }));
      width.mockRestore();
    });

    it("tells the form when the check passes, expires, fails or resets", async () => {
      const onReadyChange = vi.fn();
      const Captcha = await loadCaptcha();
      const { rerender } = render(<Captcha resetOn={{}} onReadyChange={onReadyChange} />);
      window.turnstile = api;
      document.head.querySelector<HTMLScriptElement>("script[src*='turnstile']")!.onload?.(new Event("load"));
      await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
      const options = api.render.mock.calls[0][1] as { callback: () => void; "expired-callback": () => void; "error-callback": (code: string) => boolean };
      options.callback();
      expect(onReadyChange).toHaveBeenLastCalledWith(true);
      options["expired-callback"]();
      expect(onReadyChange).toHaveBeenLastCalledWith(false);
      options.callback();
      options["error-callback"]("300030");
      expect(onReadyChange).toHaveBeenLastCalledWith(false);
      options.callback();
      rerender(<Captcha resetOn={{ errors: { form: "Wrong password" } }} onReadyChange={onReadyChange} />);
      expect(onReadyChange).toHaveBeenLastCalledWith(false);
    });

    it("unlocks the form if Turnstile can't load, so the server can explain instead", async () => {
      const onReadyChange = vi.fn();
      vi.spyOn(console, "error").mockImplementation(() => {});
      const Captcha = await loadCaptcha();
      render(<Captcha resetOn={{}} onReadyChange={onReadyChange} />);
      document.head.querySelector<HTMLScriptElement>("script[src*='turnstile']")!.onerror?.(new Event("error"));
      await vi.waitFor(() => expect(onReadyChange).toHaveBeenCalledWith(true));
      // The failure is logged on purpose; clear it so the no-console-errors check passes.
      expect(console.error).toHaveBeenCalledWith(new Error("Turnstile didn't load."));
      vi.mocked(console.error).mockClear();
    });

    it("removes the widget when the form goes away", async () => {
      const { unmount } = await renderLoaded({});
      unmount();
      expect(api.remove).toHaveBeenCalledWith("widget-1");
    });
  });
});

describe("useCaptchaReady", () => {
  afterEach(() => vi.unstubAllEnvs());

  async function readyOnMount() {
    vi.resetModules();
    const { useCaptchaReady } = await import("./Captcha");
    function Probe() {
      return <p>{String(useCaptchaReady().ready)}</p>;
    }
    render(<Probe />);
    return screen.getByText(/true|false/).textContent;
  }

  it("waits for the check when there is one", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    expect(await readyOnMount()).toBe("false");
  });

  it("is ready straight away without a site key (local development and tests)", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    expect(await readyOnMount()).toBe("true");
  });
});

describe("captchaToken", () => {
  it("reads the token Turnstile adds to the form, or undefined when there isn't one", () => {
    const formData = new FormData();
    expect(captchaToken(formData)).toBeUndefined();
    formData.set("cf-turnstile-response", "token-123");
    expect(captchaToken(formData)).toBe("token-123");
  });
});
