"use server";

import { revalidatePath } from "next/cache";
import { getHost } from "@/lib/auth/host";
import { type NewNightField, type NewNightState, newNightSchema } from "./schema";

/** Postgres' code for a unique constraint violation: here, one quiz per venue per date. */
const UNIQUE_VIOLATION = "23505";

export async function createNight(previous: NewNightState, formData: FormData): Promise<NewNightState> {
  const parsed = newNightSchema.safeParse({
    venue: formData.get("venue") ?? "",
    night_date: formData.get("night_date") ?? "",
    title: formData.get("title") ?? "",
  });
  if (!parsed.success) {
    const errors: NewNightState["errors"] = {};
    for (const issue of parsed.error.issues) {
      errors[issue.path[0] as NewNightField] ??= issue.message;
    }
    return { errors, savedCount: previous.savedCount };
  }

  const host = await getHost();
  if (!host) {
    return { errors: { form: "You’ve been signed out. Sign in again to create a quiz night." }, savedCount: previous.savedCount };
  }

  const { venue, night_date } = parsed.data;
  const { error } = await host.supabase.from("nights").insert({ ...parsed.data, org_id: host.orgId, owner_id: host.userId });
  if (error) {
    const day = new Date(`${night_date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    const message =
      error.code === UNIQUE_VIOLATION
        ? `There’s already a quiz at ${venue} on ${day}. Pick another date or venue.`
        : "The quiz night couldn’t be saved. Try again.";
    return { errors: { form: message }, savedCount: previous.savedCount };
  }

  revalidatePath("/library");
  return { savedCount: (previous.savedCount ?? 0) + 1 };
}
