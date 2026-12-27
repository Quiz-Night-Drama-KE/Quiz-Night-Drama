import { OrganizationIcon } from "@/components/icons";

/** The organization the host is working in, beside the diamond in the signed-in header. */
export function OrganizationName({ name }: Readonly<{ name: string }>) {
  return (
    <p className="flex min-w-0 items-center gap-2 border-l border-ink-200 pl-3 text-ink-900">
      <OrganizationIcon aria-hidden className="size-5 shrink-0 text-ink-600" />
      <span className="sr-only">Organization: </span>
      <span className="truncate font-display text-base font-extrabold max-[480px]:max-w-[9rem]">{name}</span>
    </p>
  );
}
