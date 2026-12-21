// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUser = vi.fn();
const getClaims = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { updateUser, getClaims } }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const { updatePassword } = await import("../actions");

function form(password: string): FormData {
  const data = new FormData();
  data.set("password", password);
  return data;
}

describe("updatePassword", () => {
  beforeEach(() => {
    getClaims.mockReset().mockResolvedValue({ data: { claims: { sub: "user" } } });
    updateUser.mockReset();
  });

  it("says so on the field when the new password is the current one", async () => {
    updateUser.mockResolvedValue({ error: { code: "same_password", status: 422 } });
    expect(await updatePassword({}, form("trivia2026"))).toEqual({
      errors: { password: "That’s your current password. Choose a different one." },
    });
  });

  it("keeps the general message for other failures", async () => {
    updateUser.mockResolvedValue({ error: { code: "unexpected_failure", status: 500 } });
    const result = await updatePassword({}, form("trivia2026"));
    expect(result.errors?.form).toMatch("couldn’t be changed");
  });
});
