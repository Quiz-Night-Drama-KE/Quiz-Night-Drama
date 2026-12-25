import { z } from "zod";
import { id } from "@/lib/actions/common";
import { MAX_SELECT_ALL } from "../queries";

export const IN_LIVE_NIGHT = "One of these questions is in the night that’s live. Delete it once that night ends.";

export const ON_PLAYED_NIGHT = "Questions asked on a played night stay, because that night’s results need them. Only questions in the library or on planned nights can be deleted.";

export const NOT_FOUND = "This question couldn’t be found. Reload the page and try again.";

/** Clears everything about an out-of-date flag, so the question isn't flagged again until it's edited. */
export const CLEARED_FLAG = {
  is_time_sensitive: false,
  freshness_reason: null,
  timeless_rewrite: null,
  ai_check: null,
} as const;

/** A bulk action takes everything "Select all" can pick. */
export const bulkIds = z.array(id).min(1).max(MAX_SELECT_ALL);
