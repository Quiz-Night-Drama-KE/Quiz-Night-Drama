import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SUPPORT_EMAIL, whatsAppSupportUrl } from "@/lib/site/contact";
import { SiteFooter } from "./SiteFooter";

describe("SiteFooter", () => {
  it("links to the terms, privacy policy, support email and WhatsApp", () => {
    render(<SiteFooter />);

    expect(
      screen.getByRole("link", { name: "Terms of Service" }),
    ).toHaveAttribute("href", "/terms");
    expect(
      screen.getByRole("link", { name: "Privacy Policy" }),
    ).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute("href", "/cookies");
    expect(screen.getByRole("link", { name: "Email support" })).toHaveAttribute(
      "href",
      `mailto:${SUPPORT_EMAIL}`,
    );
    expect(screen.getByRole("link", { name: /WhatsApp us/ })).toHaveAttribute("href", whatsAppSupportUrl());
  });
});
