import { cn } from "@/lib/utils";

const ORDER_SEPARATOR = " → ";

export function orderedItems(text: string | null | undefined): string[] | null {
  if (!text?.includes(ORDER_SEPARATOR)) return null;
  const items = text.split(ORDER_SEPARATOR).map((item) => item.trim());
  return items.length > 1 && items.every(Boolean) ? items : null;
}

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

export function AnswerText({ text, className }: Readonly<{ text: string; className?: string }>) {
  const items = orderedItems(text);
  return items ? <OrderedAnswer items={items} className={className} /> : <>{text}</>;
}
