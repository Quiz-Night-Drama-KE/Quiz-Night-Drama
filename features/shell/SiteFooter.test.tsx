import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { whatsAppSupportUrl } from "@/lib/site/contact";
import { SiteFooter } from "./SiteFooter";

const LEGAL_LINKS = [
  [/^Terms of Service/, "/terms"],
  [/^Privacy Policy/, "/privacy"],
  [/^Cookie Policy/, "/cookies"],
] as const;

describe("SiteFooter", () => {
  it("links to the legal pages in the same tab, and to WhatsApp help", () => {
    render(<SiteFooter />);
    for (const [name, href] of LEGAL_LINKS) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).not.toHaveAttribute("target");
    }
    expect(screen.getByRole("link", { name: /Help on WhatsApp/ })).toHaveAttribute("href", whatsAppSupportUrl());
  });

  it("opens the legal pages in a new tab for players, and says so", () => {
    render(<SiteFooter opensInNewTab />);
    for (const [name, href] of LEGAL_LINKS) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAccessibleName(/opens in a new tab/);
    }
  });
});
