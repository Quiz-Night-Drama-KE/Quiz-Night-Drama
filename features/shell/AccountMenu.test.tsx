import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountMenu } from "./AccountMenu";

const signOut = vi.fn<() => Promise<void>>();
vi.mock("@/features/auth/actions", () => ({ signOut: () => signOut() }));

describe("AccountMenu", () => {
  beforeEach(() => signOut.mockReset().mockResolvedValue(undefined));

  it("shows the host's initials and names the account for screen readers", () => {
    render(<AccountMenu email="rachel.kenyani@example.com" />);
    expect(screen.getByRole("button", { name: "Account: rachel.kenyani@example.com" })).toHaveTextContent("RK");
  });

  it("opens from the avatar and shows who is signed in, and where", async () => {
    render(<AccountMenu email="host@example.com" organizationName="Trivia Night" />);

    await userEvent.click(screen.getByRole("button", { name: "Account: host@example.com" }));

    expect(await screen.findByRole("menu")).toHaveTextContent("Signed in as");
    expect(screen.getByRole("menu")).toHaveTextContent("host@example.com");
    expect(screen.getByRole("menu")).toHaveTextContent("Organization: Trivia Night");
    expect(screen.getByRole("menuitem", { name: "Account settings" })).toHaveAttribute("href", "/account");
    expect(screen.getByRole("menuitem", { name: "Users" })).toHaveAttribute("href", "/users");
  });

  it("signs out from the menu", async () => {
    render(<AccountMenu email="host@example.com" />);
    await userEvent.click(screen.getByRole("button", { name: "Account: host@example.com" }));

    await userEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });

  it("signs out with the keyboard", async () => {
    render(<AccountMenu email="host@example.com" />);
    screen.getByRole("button", { name: "Account: host@example.com" }).focus();

    await userEvent.keyboard("{Enter}");
    const item = await screen.findByRole("menuitem", { name: "Sign out" });
    item.focus();
    await userEvent.keyboard("{Enter}");

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });
});

describe("AccountMenu with a name", () => {
  it("uses the host's name for the initials and label", () => {
    render(<AccountMenu email="host@example.com" name="Imali Kenyani" />);
    expect(screen.getByRole("button", { name: "Account: Imali Kenyani, host@example.com" })).toHaveTextContent("IK");
  });
});
