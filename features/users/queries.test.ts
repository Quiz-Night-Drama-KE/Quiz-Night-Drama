import { describe, expect, it, vi } from "vitest";
import type { Host } from "@/lib/auth/host";
import { listMembers } from "./queries";

vi.mock("server-only", () => ({}));

const row = (email: string, joinedAt: string, role = "admin") => ({ user_id: email, email, display_name: null, role, joined_at: joinedAt });

describe("listMembers", () => {
  it("lists the owner first, then the newest to join", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [row("owner@example.com", "2026-01-01T00:00:00Z", "owner"), row("new@example.com", "2026-12-20T00:00:00Z"), row("mid@example.com", "2026-06-01T00:00:00Z")],
      error: null,
    });
    const members = await listMembers({ supabase: { rpc }, orgId: "org" } as unknown as Host);
    expect(members?.map((member) => member.email)).toEqual(["owner@example.com", "new@example.com", "mid@example.com"]);
  });
});
