import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { whatsAppSupportUrl } from "@/lib/site/contact";
import { WhatsAppButton } from "./WhatsAppButton";

describe("WhatsAppButton", () => {
  it("opens a WhatsApp chat with support in a new tab", () => {
    render(<WhatsAppButton />);
    const link = screen.getByRole("link", { name: "Chat with support on WhatsApp" });
    expect(link).toHaveAttribute("href", whatsAppSupportUrl());
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
