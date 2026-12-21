import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountMenu } from "./AccountMenu";

const signOut = vi.fn<() => Promise<void>>();
vi.mock("@/features/auth/actions", () => ({ signOut: () => signOut() }));
const switchOrganization = vi.fn<(orgId: string) => Promise<{ error?: string }>>();
const replayTour = vi.fn();
vi.mock("@/features/onboarding/WelcomeTour", () => ({ replayTour: () => replayTour() }));
vi.mock("@/features/organizations/actions", () => ({ switchOrganization: (orgId: string) => switchOrganization(orgId) }));

describe("AccountMenu", () => {
  beforeEach(() => signOut.mockReset().mockResolvedValue(undefined));

  it("shows the host's initials and names the account for screen readers", () => {
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="rachel.kenyani@example.com" />);
    const button = screen.getByRole("button", { name: "Account: rachel.kenyani@example.com" });
    expect(button.querySelector("[data-initials]")).toHaveAttribute("data-initials", "RK");
    // No visible text of its own, so nothing can clash with the label.
    expect(button).toHaveTextContent("");
  });

  it("shows only the avatar in the navbar, keeping the organization's name inside the menu", () => {
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" organizationName="Nairobi Quiz Co." />);
    expect(screen.getByRole("button", { name: "Account: host@example.com, Nairobi Quiz Co." })).not.toHaveTextContent("Nairobi Quiz Co.");
  });

  it("opens from the avatar and shows who is signed in, and where", async () => {
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" organizationName="Quiz Night Drama" />);

    await userEvent.click(screen.getByRole("button", { name: "Account: host@example.com, Quiz Night Drama" }));

    expect(await screen.findByRole("menu")).toHaveTextContent("Signed in as");
    expect(screen.getByRole("menu")).toHaveTextContent("host@example.com");
    expect(screen.getByRole("menu")).toHaveTextContent("Organization: Quiz Night Drama");
    expect(screen.getByRole("menuitem", { name: "Account settings" })).toHaveAttribute("href", "/account");
    expect(screen.getByRole("menuitem", { name: "Team" })).toHaveAttribute("href", "/users");
    // Support is the floating WhatsApp button; the menu replays the welcome tour.
    expect(screen.queryByRole("menuitem", { name: /WhatsApp/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "Take the tour" }));
    expect(replayTour).toHaveBeenCalledOnce();
    // Venues moved to the main navigation.
    expect(screen.queryByRole("menuitem", { name: "Venues" })).not.toBeInTheDocument();
  });

  it("signs out from the menu", async () => {
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" />);
    await userEvent.click(screen.getByRole("button", { name: "Account: host@example.com" }));

    await userEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });

  it("signs out with the keyboard", async () => {
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" />);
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
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" name="Imali Kenyani" />);
    expect(screen.getByRole("button", { name: "Account: Imali Kenyani, host@example.com" }).querySelector("[data-initials]")).toHaveAttribute("data-initials", "IK");
  });

  it("switches organization for people in more than one", async () => {
    switchOrganization.mockResolvedValue({});
    const organizations = [
      { id: "org-a", name: "Pop's Diner", role: "owner" as const },
      { id: "org-b", name: "Nairobi Quiz Co.", role: "host" as const },
    ];
    render(<AccountMenu userId="00000000-0000-4000-8000-000000000001" email="host@example.com" organizationName="Pop's Diner" role="owner" organizations={organizations} activeOrgId="org-a" />);
    await userEvent.click(screen.getByRole("button", { name: "Account: host@example.com, Pop's Diner" }));
    expect(await screen.findByRole("menuitemradio", { name: /Pop's Diner/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("menuitemradio", { name: /Nairobi Quiz Co\./ }));
    await waitFor(() => expect(switchOrganization).toHaveBeenCalledWith("org-b"));
  });
});
