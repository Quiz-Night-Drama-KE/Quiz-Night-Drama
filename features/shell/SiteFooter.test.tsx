import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SUPPORT_EMAIL } from "@/lib/site/contact";
import { SiteFooter } from "./SiteFooter";

describe("SiteFooter", () => {
  it("links to the terms, privacy policy, support email and WhatsApp", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Email support" })).toHaveAttribute("href", `mailto:${SUPPORT_EMAIL}`);
    const whatsApp = screen.getByRole("link", { name: "WhatsApp" });
    expect(whatsApp).toHaveAttribute("href", "https://wa.me/254710515773?text=Hi%2C%20I%20need%20help%20with%20Quiz%20Night%20Drama.");
    expect(whatsApp).toHaveAttribute("target", "_blank");
  });
});
