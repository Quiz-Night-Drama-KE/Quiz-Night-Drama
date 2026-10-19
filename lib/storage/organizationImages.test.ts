import { describe, expect, it, vi } from "vitest";
import { removeOrganizationImages } from "./organizationImages";

vi.mock("server-only", () => ({}));

function fakeStorage(pages: { name: string }[][], removeError: unknown = null) {
  const list = vi.fn(async () => ({ data: pages.shift() ?? [], error: null }));
  const remove = vi.fn(async () => ({ error: removeError }));
  const supabase = { storage: { from: () => ({ list, remove }) } } as never;
  return { supabase, list, remove };
}

describe("removeOrganizationImages", () => {
  it("removes every page of images in the organization's folder", async () => {
    const { supabase, remove } = fakeStorage([[{ name: "a.jpg" }, { name: "b.png" }], [{ name: "c.webp" }]]);
    expect(await removeOrganizationImages(supabase, "org-1")).toBe(true);
    expect(remove).toHaveBeenNthCalledWith(1, ["org-1/a.jpg", "org-1/b.png"]);
    expect(remove).toHaveBeenNthCalledWith(2, ["org-1/c.webp"]);
  });

  it("reports failure so nothing else is deleted", async () => {
    const { supabase } = fakeStorage([[{ name: "a.jpg" }]], { message: "denied" });
    expect(await removeOrganizationImages(supabase, "org-1")).toBe(false);
  });
});
