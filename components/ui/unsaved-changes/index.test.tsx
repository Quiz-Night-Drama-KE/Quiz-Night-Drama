import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../dialogs/dialog";
import { interceptedHref, UnsavedChangesProvider, useFormDirty, useGuardedRouter, useUnsavedChanges, useValuesDirty } from "./index";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/plan" }));

/** A name field whose saves bump the reset key, so what's saved becomes the new baseline. */
function NameEditor() {
  const [name, setName] = useState("Quiz");
  const [savedCount, setSavedCount] = useState(0);
  const isDirty = useValuesDirty({ name }, { resetKey: savedCount });
  useUnsavedChanges(isDirty);
  return (
    <>
      <label>
        Name <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button type="button" onClick={() => setSavedCount((count) => count + 1)}>
        Save
      </button>
      <p>{isDirty ? "dirty" : "clean"}</p>
    </>
  );
}

const followed = vi.fn();
function Page({ children = <NameEditor /> }: Readonly<{ children?: React.ReactNode }>) {
  return (
    <UnsavedChangesProvider>
      {children}
      {/* A plain anchor: the guard handles next/link and <a> the same way, before either's click handler. */}
      { }
      <a
        href="/past-quizzes"
        onClick={(event) => {
          event.preventDefault();
          followed();
        }}
      >
        Past quizzes
      </a>
    </UnsavedChangesProvider>
  );
}

const nameField = () => screen.getByLabelText("Name");

beforeEach(() => {
  // jsdom would really traverse history (asynchronously) when a saved editor steps off its extra entry.
  vi.spyOn(window.history, "back").mockImplementation(() => {});
  push.mockReset();
  followed.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "");
});

describe("interceptedHref", () => {
  const here = { href: "http://localhost/plan?x=1", origin: "http://localhost", pathname: "/plan", search: "?x=1" };
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  const link = (attributes: Record<string, string>) => {
    const anchor = document.createElement("a");
    Object.entries(attributes).forEach(([name, value]) => anchor.setAttribute(name, value));
    return anchor;
  };

  it("returns the address of an in-app link", () => {
    expect(interceptedHref(click, link({ href: "/past-quizzes?page=2#top" }), here)).toBe("/past-quizzes?page=2#top");
    expect(interceptedHref(click, link({ href: "/plan?x=2" }), here)).toBe("/plan?x=2");
  });

  it("leaves modifier and middle clicks, new tabs, downloads, other sites and same-page links alone", () => {
    const anchor = link({ href: "/past-quizzes" });
    expect(interceptedHref({ ...click, metaKey: true }, anchor, here)).toBeNull();
    expect(interceptedHref({ ...click, ctrlKey: true }, anchor, here)).toBeNull();
    expect(interceptedHref({ ...click, shiftKey: true }, anchor, here)).toBeNull();
    expect(interceptedHref({ ...click, button: 1 }, anchor, here)).toBeNull();
    expect(interceptedHref({ ...click, defaultPrevented: true }, anchor, here)).toBeNull();
    expect(interceptedHref(click, link({ href: "/past-quizzes", target: "_blank" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "/export.csv", download: "" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "https://example.com/" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "mailto:hi@example.com" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "#rounds" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "/plan?x=1#rounds" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "/plan?x=1" }), here)).toBeNull();
    expect(interceptedHref(click, link({ href: "/past-quizzes", "data-unsaved-changes-ignore": "" }), here)).toBeNull();
    expect(interceptedHref(click, null, here)).toBeNull();
  });
});

describe("UnsavedChangesProvider", () => {
  it("follows links straight away when nothing changed", async () => {
    render(<Page />);
    await userEvent.click(screen.getByRole("link", { name: "Past quizzes" }));
    expect(followed).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("asks before following a link with unsaved changes, with Keep editing focused", async () => {
    render(<Page />);
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("link", { name: "Past quizzes" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    expect(dialog).toHaveAccessibleDescription("You’ve made changes that aren’t saved. If you leave now, they’ll be lost.");
    await waitFor(() => expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus());
    expect(followed).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(followed).not.toHaveBeenCalled();
    expect(nameField()).toHaveValue("Quiz!");
  });

  it("continues to the link after Discard and leave", async () => {
    render(<Page />);
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("link", { name: "Past quizzes" }));
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(followed).toHaveBeenCalledOnce());
  });

  it("treats a change typed back to the original as no change", async () => {
    render(<Page />);
    await userEvent.type(nameField(), "!");
    expect(screen.getByText("dirty")).toBeInTheDocument();
    await userEvent.type(nameField(), "{Backspace}");
    expect(screen.getByText("clean")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Past quizzes" }));
    expect(followed).toHaveBeenCalledOnce();
  });

  it("doesn't ask right after a save", async () => {
    render(<Page />);
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("clean")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Past quizzes" }));
    expect(followed).toHaveBeenCalledOnce();
    // Changing it again after the save is unsaved again.
    await userEvent.type(nameField(), "?");
    expect(screen.getByText("dirty")).toBeInTheDocument();
  });

  it("uses the browser's prompt on close or reload only while something is unsaved", async () => {
    render(<Page />);
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(false);
    await userEvent.type(nameField(), "!");
    expect(unload()).toBe(true);
    await userEvent.type(nameField(), "{Backspace}");
    expect(unload()).toBe(false);
  });

  it("catches Back with an extra history entry, and asks", async () => {
    const back = vi.spyOn(window.history, "go").mockImplementation(() => {});
    render(<Page />);
    const before = window.history.length;
    await userEvent.type(nameField(), "!");
    expect(window.history.length).toBe(before + 1);
    expect(window.history.state).toMatchObject({ __unsavedChangesSentinel: true });

    // Back lands on this page's original entry.
    act(() => window.dispatchEvent(new PopStateEvent("popstate", { state: null })));
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(back).toHaveBeenCalledWith(-2));
    back.mockRestore();
  });

  it("lets Back go straight through once the changes are undone", async () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    render(<Page />);
    await userEvent.type(nameField(), "!");
    await userEvent.type(nameField(), "{Backspace}");
    act(() => window.dispatchEvent(new PopStateEvent("popstate", { state: null })));
    expect(back).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    back.mockRestore();
  });

  it("steps off the extra history entry once the changes are saved", async () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    render(<Page />);
    await userEvent.type(nameField(), "!");
    expect(back).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(back).toHaveBeenCalledOnce());
    back.mockRestore();
  });

  it("guards router calls made through useGuardedRouter", async () => {
    function GoButton() {
      const router = useGuardedRouter();
      return (
        <button type="button" onClick={() => void router.push("/live/game")}>
          Go
        </button>
      );
    }
    render(
      <Page>
        <NameEditor />
        <GoButton />
      </Page>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(push).toHaveBeenCalledWith("/live/game");
    push.mockReset();
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/live/game"));
  });
});

describe("Dialog with unsaved changes", () => {
  function EditDialog() {
    const [isOpen, setIsOpen] = useState(true);
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogTitle>Edit name</DialogTitle>
          <NameEditor />
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button onClick={() => setIsOpen(false)}>Save and close</Button>
        </DialogContent>
      </Dialog>
    );
  }

  it("closes straight away when nothing changed", async () => {
    render(<Page>{<EditDialog />}</Page>);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("asks before Escape or a click outside closes it with unsaved changes", async () => {
    render(<Page>{<EditDialog />}</Page>);
    await userEvent.type(nameField(), "!");
    await userEvent.keyboard("{Escape}");
    await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus());
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Edit name" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it.each(["Cancel", "Close"])("closes straight away with unsaved changes when %s is pressed", async (button) => {
    render(<Page>{<EditDialog />}</Page>);
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("button", { name: button }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("closes without asking when the dialog closes itself after a save", async () => {
    render(<Page>{<EditDialog />}</Page>);
    await userEvent.type(nameField(), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save and close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("guards dialogs even without the app provider", async () => {
    render(<EditDialog />);
    await userEvent.type(nameField(), "!");
    await userEvent.keyboard("{Escape}");
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
  });
});

describe("useFormDirty", () => {
  function HiddenWidgetForm() {
    const formRef = useRef<HTMLFormElement>(null);
    const [colour, setColour] = useState("red");
    const [savedCount, setSavedCount] = useState(0);
    const [token, setToken] = useState(1);
    const isDirty = useFormDirty(formRef, { resetKey: savedCount, ignore: ["token"] });
    return (
      <form ref={formRef}>
        <input type="hidden" name="colour" value={colour} />
        <input type="hidden" name="token" value={String(token)} readOnly />
        <label>
          Notes <input name="notes" defaultValue="" />
        </label>
        <button type="button" onClick={() => setColour(colour === "red" ? "blue" : "red")}>
          Toggle colour
        </button>
        <button type="button" onClick={() => setSavedCount((count) => count + 1)}>
          Save
        </button>
        <button type="button" onClick={() => setToken((value) => value + 1)}>
          New token
        </button>
        <p>{isDirty ? "dirty" : "clean"}</p>
      </form>
    );
  }

  it("notices typed changes and hidden inputs from custom widgets, and reverts", async () => {
    render(<HiddenWidgetForm />);
    expect(screen.getByText("clean")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Notes"), "x");
    await screen.findByText("dirty");
    await userEvent.clear(screen.getByLabelText("Notes"));
    await screen.findByText("clean");
    await userEvent.click(screen.getByRole("button", { name: "Toggle colour" }));
    await screen.findByText("dirty");
    await userEvent.click(screen.getByRole("button", { name: "Toggle colour" }));
    await screen.findByText("clean");
    // Ignored fields (e.g. a captcha token) never count.
    await userEvent.click(screen.getByRole("button", { name: "New token" }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(screen.getByText("clean")).toBeInTheDocument();
  });

  it("takes the saved values as the new baseline", async () => {
    render(<HiddenWidgetForm />);
    await userEvent.type(screen.getByLabelText("Notes"), "x");
    await screen.findByText("dirty");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("clean");
  });
});
