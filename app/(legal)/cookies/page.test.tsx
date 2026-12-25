import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ACTIVE_ORG_COOKIE } from "@/lib/auth/host";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/sessionLifetime";
import { DEVICE_COOKIE, TEAM_COOKIE } from "@/features/play/join/session";
import { SETUP_LATER_KEY } from "@/features/onboarding/HelpButton";
import CookiesPage from "./page";

vi.mock("server-only", () => ({}));

describe("Cookie Policy", () => {
  it("lists every cookie the app sets by its real name", () => {
    render(<CookiesPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Cookie Policy" })).toBeInTheDocument();
    for (const name of [ACTIVE_ORG_COOKIE, SESSION_ONLY_COOKIE, DEVICE_COOKIE, TEAM_COOKIE, SETUP_LATER_KEY]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });
});
