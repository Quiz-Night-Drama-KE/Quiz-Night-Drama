import { CheckIcon, LoaderCircleIcon } from "@/components/icons";
import { FormMessage } from "@/features/auth/form/FormMessage";

export type Status = { state: "saving" } | { state: "saved" } | { state: "error"; message: string };

/** Live save feedback under a question: spinner while saving, a tick once saved, or the error. */
export function SaveStatus({ status }: Readonly<{ status?: Status }>) {
  if (!status) return null;
  if (status.state === "saving") {
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm text-ink-600">
        <LoaderCircleIcon aria-hidden className="size-4 animate-spin" /> Saving…
      </span>
    );
  }
  if (status.state === "saved") {
    return (
      <span role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
        <CheckIcon aria-hidden className="size-4" /> Saved
      </span>
    );
  }
  return <FormMessage>{status.message}</FormMessage>;
}
