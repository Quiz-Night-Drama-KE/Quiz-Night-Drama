import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UnsavedChangesProvider } from "@/components/ui/unsaved-changes";
import { AccountForms } from "../AccountForms/AccountForms";

const followed = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/account" }));
import type { FormState } from "../actions";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;
const actions = { updateDisplayName: vi.fn<Action>(), updateEmail: vi.fn<Action>(), updatePassword: vi.fn<Action>(), updateOrganizationName: vi.fn<Action>() };
const deleteOrganization = vi.fn<(name: string) => Promise<{ error?: string }>>();
vi.mock("../actions", () => ({
  updateDisplayName: (previous: FormState, formData: FormData) => actions.updateDisplayName(previous, formData),
  updateEmail: (previous: FormState, formData: FormData) => actions.updateEmail(previous, formData),
  updatePassword: (previous: FormState, formData: FormData) => actions.updatePassword(previous, formData),
  updateOrganizationName: (previous: FormState, formData: FormData) => actions.updateOrganizationName(previous, formData),
  deleteOrganization: (name: string) => deleteOrganization(name),
}));

const props = { displayName: "Imali", email: "host@example.com", organizationName: "Quiz Night Drama", role: "owner" as const, userId: "u1", hasPassword: true, usesGoogle: false };
const section = (name: string) => screen.getByRole("region", { name });

describe("AccountForms", () => {
  beforeEach(() => followed.mockReset());
  beforeEach(() => Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({ message: "Saved.", savedCount: 1 })));

  it("summarises who is signed in and where", () => {
    render(<AccountForms {...props} />);
    // Their team avatar, the same one as on the Team page.
    expect(document.querySelector("svg")).not.toBeNull();
    expect(screen.getAllByText("Owner").length).toBeGreaterThan(0);
  });

  it("shows a long name and email in full, wrapping instead of truncating", () => {
    const email = "a.very.long.address.for.a.host@some-quiz-company.example.com";
    render(<AccountForms {...props} displayName="Rachel Wanjiru Kenyani-Muthoni" email={email} />);
    const nameLine = screen.getAllByText("Rachel Wanjiru Kenyani-Muthoni")[0];
    expect(nameLine).not.toHaveClass("truncate");
    expect(screen.getByText(email)).not.toHaveClass("truncate");
    expect(screen.getAllByText("Quiz Night Drama")[0]).toBeInTheDocument();
  });

  it("keeps Save disabled until something changes, then saves the name", async () => {
    render(<AccountForms {...props} />);
    const save = within(section("Profile")).getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    const name = screen.getByLabelText(/^Name/);
    await userEvent.clear(name);
    await userEvent.type(name, "Imali Kenyani");
    expect(save).toBeEnabled();
    await userEvent.click(save);
    await waitFor(() => expect(actions.updateDisplayName.mock.calls[0][1].get("display_name")).toBe("Imali Kenyani"));
    expect(await within(section("Profile")).findByRole("status")).toHaveTextContent("Saved.");
  });

  it("turns Save off again when the name is cleared or put back as it was", async () => {
    render(<AccountForms {...props} displayName="" />);
    const save = within(section("Profile")).getByRole("button", { name: "Save" });
    const name = screen.getByLabelText(/^Name/);
    await userEvent.type(name, "Imali");
    expect(save).toBeEnabled();
    await userEvent.clear(name);
    expect(save).toBeDisabled();
    await userEvent.type(name, "   ");
    expect(save).toBeDisabled();
  });

  it("turns Save off when an edited name is put back as it was", async () => {
    render(<AccountForms {...props} />);
    const save = within(section("Profile")).getByRole("button", { name: "Save" });
    const name = screen.getByLabelText(/^Name/);
    await userEvent.type(name, "x");
    expect(save).toBeEnabled();
    await userEvent.type(name, "{backspace}");
    expect(save).toBeDisabled();
  });

  it("changes the email, showing the current one", async () => {
    render(<AccountForms {...props}  initialTab="sign-in" />);
    expect(screen.getByLabelText("Current email")).toHaveValue("host@example.com");
    // Paste rather than type key by key: same change for the guard, far less work under full-suite load.
    await userEvent.click(screen.getByLabelText("New email"));
    await userEvent.paste("new@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Change email" }));
    await waitFor(() => expect(actions.updateEmail.mock.calls[0][1].get("email")).toBe("new@example.com"));
  });

  describe("an email change waiting for its links", () => {
    const pending = { ...props, pendingEmail: "new@example.com" };

    it("says which inboxes still need opening, and tucks the form away so the host doesn't ask again", async () => {
      render(<AccountForms {...pending}  initialTab="sign-in" />);
      const email = section("Email address");
      expect(email).toHaveTextContent("Your email change is waiting for confirmation");
      expect(email).toHaveTextContent("We sent one to host@example.com and one to new@example.com.");
      expect(within(email).queryByLabelText("New email")).not.toBeInTheDocument();

      await userEvent.click(within(email).getByRole("button", { name: "Use a different address instead" }));
      expect(within(email).getByLabelText("New email")).toBeInTheDocument();
    });

    it("after the first link, says one more step is left", () => {
      render(<AccountForms {...pending} emailChangeStep="half" />);
      expect(section("Email address")).toHaveTextContent("One more step to change your email");
      expect(section("Email address")).toHaveTextContent("One link is confirmed. Open the link in the other inbox to finish.");
    });

    it("after the last link, confirms the new sign-in email", () => {
      render(<AccountForms {...props} email="new@example.com" emailChangeStep="done" />);
      expect(section("Email address")).toHaveTextContent("Email changed");
      expect(section("Email address")).toHaveTextContent("You now sign in with new@example.com.");
      // The note and the form share the right-hand column, note first.
      const note = screen.getByText("Email changed").closest("[data-slot=notice]")!;
      const form = within(section("Email address")).getByLabelText("New email").closest("form")!;
      expect(note.parentElement).toBe(form.parentElement);
      expect(note.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  it("asks for the current password and shows errors", async () => {
    actions.updatePassword.mockResolvedValue({ error: "Your current password isn’t right." });
    render(<AccountForms {...props}  initialTab="sign-in" />);
    await userEvent.type(screen.getByLabelText("Current password"), "old-pass1");
    await userEvent.type(screen.getByLabelText("New password"), "trivia2026");
    await userEvent.type(screen.getByLabelText("Confirm new password"), "trivia2026");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(actions.updatePassword.mock.calls[0][1].get("current_password")).toBe("old-pass1"));
    expect(actions.updatePassword.mock.calls[0][1].get("password")).toBe("trivia2026");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your current password isn’t right.");
  });

  it("lets owners and admins rename the organization", async () => {
    const { rerender } = render(<AccountForms {...props} role="admin" />);
    expect(screen.getByLabelText(/^Organization name/)).toBeInTheDocument();
    rerender(<AccountForms {...props} />);
    await userEvent.type(screen.getByLabelText(/^Organization name/), " Ltd");
    await userEvent.click(within(section("Organization")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(actions.updateOrganizationName.mock.calls[0][1].get("name")).toBe("Quiz Night Drama Ltd"));
  });

  it("puts a name error on the Name field, clears it on edit", async () => {
    actions.updateDisplayName.mockResolvedValueOnce({ errors: { display_name: "Enter your name." } });
    render(<AccountForms {...props} />);
    const name = screen.getByLabelText(/^Name/);
    await userEvent.type(name, " K");
    await userEvent.click(within(section("Profile")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(actions.updateDisplayName).toHaveBeenCalled());
    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
    expect(name).toHaveAccessibleDescription("Enter your name.");
    await userEvent.type(name, "I");
    expect(name).not.toHaveAttribute("aria-invalid", "true");
  });

  it("puts an organization name error on its field", async () => {
    actions.updateOrganizationName.mockResolvedValueOnce({ errors: { name: "Enter the organization’s name." } });
    render(<AccountForms {...props} />);
    const field = screen.getByLabelText(/^Organization name/);
    await userEvent.type(field, "x");
    await userEvent.click(within(section("Organization")).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(field).toHaveAttribute("aria-invalid", "true"));
    expect(field).toHaveAccessibleDescription("Enter the organization’s name.");
    await userEvent.type(field, "y");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });

  it("lets someone who signs in with Google set a first password, without a current one", async () => {
    render(<AccountForms {...props} hasPassword={false} usesGoogle  initialTab="sign-in" />);
    expect(screen.getByText(/You sign in with Google/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Password", { selector: "input" }), "trivia2026");
    await userEvent.type(screen.getByLabelText("Confirm password"), "trivia2026");
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));
    await waitFor(() => expect(actions.updatePassword.mock.calls[0][1].get("password")).toBe("trivia2026"));
  });

  it("splits settings into Profile, Authentication and Danger zone tabs, and keeps typing when switching", async () => {
    render(<AccountForms {...props} />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Profile", "Authentication", "Danger zone"]);
    expect(screen.getByLabelText(/^Name/)).toBeVisible();
    await userEvent.type(screen.getByLabelText(/^Name/), " K");
    await userEvent.click(screen.getByRole("tab", { name: "Authentication" }));
    expect(screen.getByLabelText("New email")).toBeVisible();
    expect(window.location.search).toBe("?tab=sign-in");
    await userEvent.click(screen.getByRole("tab", { name: "Profile" }));
    expect(screen.getByLabelText(/^Name/)).toHaveValue("Imali K");
  });

  it("opens Authentication when arriving from an email change link", () => {
    render(<AccountForms {...props} emailChangeStep="done" />);
    expect(screen.getByRole("tab", { name: "Authentication" })).toHaveAttribute("aria-selected", "true");
  });

  it("gives admins no Danger zone tab, even from a link", () => {
    render(<AccountForms {...props} role="admin" initialTab="danger" />);
    expect(screen.queryByRole("tab", { name: "Danger zone" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Profile" })).toHaveAttribute("aria-selected", "true");
  });

  it("hides deleting the organization from admins", () => {
    render(<AccountForms {...props} role="admin" />);
    expect(screen.queryByRole("button", { name: "Delete organization" })).not.toBeInTheDocument();
  });

  it("deletes the organization only after its name is typed", async () => {
    deleteOrganization.mockResolvedValue({ error: "Something went wrong." });
    render(<AccountForms {...props}  initialTab="danger" />);
    await userEvent.click(screen.getByRole("button", { name: "Delete organization" }));
    const dialog = await screen.findByRole("alertdialog");
    const confirm = within(dialog).getByRole("button", { name: "Delete organization" });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText(/Type Quiz Night Drama to confirm/), "quiz night drama");
    await userEvent.click(confirm);
    expect(deleteOrganization).toHaveBeenCalledWith("Quiz Night Drama");
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Something went wrong.");
  });

  it("asks before leaving with unsaved changes, but not once they're put back", async () => {
    render(
      <UnsavedChangesProvider>
        <AccountForms {...props} />
        { }
        <a href="/plan" onClick={(event) => { event.preventDefault(); followed(); }}>
          Plan
        </a>
      </UnsavedChangesProvider>,
    );
    const name = screen.getByLabelText(/^Name/);
    await userEvent.type(name, "!");
    await userEvent.click(screen.getByRole("link", { name: "Plan" }));
    // Generous waits: this test types a lot, and the full suite runs many files at once.
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" }, { timeout: 10000 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(followed).not.toHaveBeenCalled();

    await userEvent.type(name, "{Backspace}");
    await userEvent.type(screen.getByLabelText("New email"), "new@example.com");
    await userEvent.click(screen.getByRole("link", { name: "Plan" }));
    await userEvent.click(await screen.findByRole("button", { name: "Discard and leave" }, { timeout: 10000 }));
    await waitFor(() => expect(followed).toHaveBeenCalledOnce(), { timeout: 10000 });
  }, 40000);

  it("doesn't ask after the change is saved", async () => {
    render(
      <UnsavedChangesProvider>
        <AccountForms {...props} />
        { }
        <a href="/plan" onClick={(event) => { event.preventDefault(); followed(); }}>
          Plan
        </a>
      </UnsavedChangesProvider>,
    );
    await userEvent.type(screen.getByLabelText(/^Name/), " K");
    await userEvent.click(within(section("Profile")).getByRole("button", { name: "Save" }));
    await within(section("Profile")).findByRole("status");
    // The save is settled once Save turns back off; only then is leaving expected to be quiet.
    await waitFor(() => expect(within(section("Profile")).getByRole("button", { name: "Save" })).toBeDisabled());
    await userEvent.click(screen.getByRole("link", { name: "Plan" }));
    await waitFor(() => expect(followed).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });
});
