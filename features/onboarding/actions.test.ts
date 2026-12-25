import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { dismissSetupChecklist, restoreSetupChecklist } = await import("./actions");

const ORG = "00000000-0000-4000-8000-000000000001";

function signIn() {
  const fake = fakeSupabase();
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe.each([
  ["dismissSetupChecklist", dismissSetupChecklist, "dismiss_setup_checklist", "couldn’t be hidden"],
  ["restoreSetupChecklist", restoreSetupChecklist, "restore_setup_checklist", "couldn’t be shown"],
])("%s", (_name, action, rpcName, failure) => {
  it("needs a signed-in host", async () => {
    expect((await action()).error).toContain("signed out");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("acts on the host's own organization only", async () => {
    const fake = signIn();
    expect(await action()).toEqual({});
    expect(fake.rpc).toHaveBeenCalledWith(rpcName, { target_org_id: ORG });
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("reports a database error without refreshing", async () => {
    const fake = signIn();
    fake.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect((await action()).error).toContain(failure);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
