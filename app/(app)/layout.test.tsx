import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/organizations/PendingInvitationsPrompt", () => ({ PendingInvitationsPrompt: () => null }));
vi.mock("@/features/shell/menus/CurrentCreateMenu", () => ({ CurrentCreateMenu: () => <button type="button">Create</button> }));
vi.mock("@/features/shell/menus/CurrentAccount", () => ({ CurrentAccount: () => <button type="button">Account</button> }));
vi.mock("@/features/shell/SiteFooter", () => ({ SiteFooter: () => null }));
vi.mock("@/features/onboarding/CurrentWelcomeTour", () => ({ CurrentWelcomeTour: () => null }));
vi.mock("@/features/onboarding/CurrentHelpButton", () => ({ CurrentHelpButton: () => null }));
vi.mock("@/features/shell/nav/CurrentOrganization", () => ({ CurrentOrganization: () => <p>Nairobi Quiz Co.</p> }));
vi.mock("@/features/shell/nav/LiveGameStatus", () => ({ LiveGameStatus: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/nights" }));

const AppLayout = (await import("./layout")).default;

describe("App header", () => {
  it("centres the tabs on wide screens: logo left, tabs in the middle column, the avatar right (creating happens on each page)", async () => {
    render(<AppLayout>page</AppLayout>);
    // The top tabs sit in the header; the phone tab bar is outside it.
    const navs = await screen.findAllByRole("navigation", { name: "Main" });
    const header = navs.map((nav) => nav.closest("header")).find(Boolean) as HTMLElement;
    expect(header.className).toContain("min-[860px]:grid-cols-[1fr_auto_1fr]");
    const children = [...header.children];
    // The diamond links home, with the organization's name beside it.
    expect(children[0].querySelector("a")).toHaveAccessibleName("Quiz Night Drama, Nights");
    expect(children[0]).toHaveTextContent("Nairobi Quiz Co.");
    expect(children[1]).toHaveAccessibleName("Main");
    const right = children[2] as HTMLElement;
    expect(right.className).toContain("min-[860px]:col-start-3");
    expect(right).toHaveTextContent("Account");
    expect(right).not.toHaveTextContent("Create");
  });

  it("has one floating button, help, with WhatsApp support moved to the footer", () => {
    render(<AppLayout>page</AppLayout>);
    expect(screen.queryByRole("link", { name: "Chat with support on WhatsApp" })).not.toBeInTheDocument();
  });

  it("links the logo home to Nights", () => {
    render(<AppLayout>page</AppLayout>);
    expect(screen.getByRole("link", { name: "Quiz Night Drama, Nights" })).toHaveAttribute("href", "/nights");
  });

  it("offers Skip to content first, pointing at the main content", () => {
    render(<AppLayout><p>Page</p></AppLayout>);
    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(skip).toHaveAttribute("href", "#main");
    expect(document.getElementById("main")?.tagName).toBe("MAIN");
  });
});
