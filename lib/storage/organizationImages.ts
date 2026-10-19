import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { SLIDE_IMAGE_BUCKET } from "./slideImages";

const PAGE_SIZE = 100;

/** Removes every slide image in an organization's folder. Returns false if any step fails. */
export async function removeOrganizationImages(supabase: SupabaseClient<Database>, orgId: string): Promise<boolean> {
  const bucket = supabase.storage.from(SLIDE_IMAGE_BUCKET);
  for (;;) {
    const { data, error } = await bucket.list(orgId, { limit: PAGE_SIZE });
    if (error) return false;
    if (!data.length) return true;
    const { error: removeError } = await bucket.remove(data.map((file) => `${orgId}/${file.name}`));
    if (removeError) return false;
  }
}
