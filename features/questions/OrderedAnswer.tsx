import { cn } from "@/lib/utils";

const ORDER_SEPARATOR = " → ";

/** The items of a "put in order" answer written as text (describeAnswer's "A → B → C"), or null for any other answer. */
export function orderedItems(text: string | null | undefined): string[] | null {
  if (!text?.includes(ORDER_SEPARATOR)) return null;
  const items = text.split(ORDER_SEPARATOR).map((item) => item.trim());
  return items.length > 1 && items.every(Boolean) ? items : null;
}

/**
 * A "put in order" answer as a numbered vertical list of compact chips: it stays readable on a phone,
 * where "A → B → C" wraps into a mess. Built from spans so it sits inside a paragraph or a description.
 */
export function OrderedAnswer({ items, className }: Readonly<{ items: string[]; className?: string }>) {
  return (
    <span role="list" aria-label="In this order" className={cn("flex min-w-0 flex-col gap-1 text-left", className)}>
      {items.map((item, index) => (
        <span key={`${index}-${item}`} role="listitem" className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-ink-900 text-xs font-bold text-white tabular-nums">
            {index + 1}
          </span>
          <span className="min-w-0 wrap-break-word rounded-md border border-ink-200 bg-white px-2.5 py-1 text-[0.95rem] font-semibold text-ink-900">{item}</span>
        </span>
      ))}
    </span>
  );
}

/** An answer as text, drawn as the numbered list when it's an ordering. */
export function AnswerText({ text, className }: Readonly<{ text: string; className?: string }>) {
  const items = orderedItems(text);
  return items ? <OrderedAnswer items={items} className={className} /> : <>{text}</>;
}
