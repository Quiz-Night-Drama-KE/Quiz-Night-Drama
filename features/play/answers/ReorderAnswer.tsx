import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { SortableList } from "@/components/ui/layout/sortable-list";
import { cn } from "@/lib/utils";
import type { AnswerProps } from "./answerTypes";

const row = "flex min-w-0 items-center gap-2 rounded-md bg-type-reorder-bg py-1.5 ps-1 pe-3 font-bold text-type-reorder-fg";

/**
 * Reorder question: drag each item by its handle into place (or from the keyboard: focus the
 * handle, Space, arrow keys, Space), then save the order.
 */
export function ReorderAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const saved = question.myAnswer;
  const [order, setOrder] = useState<string[]>(Array.isArray(saved) ? saved : (question.items ?? []));
  // The list resets to its items whenever they change, so only make new ones when the order does.
  const items = useMemo(() => order.map((item) => ({ id: item })), [order]);
  return (
    <div className="grid gap-2">
      {disabled ? (
        <ol className="grid gap-1.5">
          {order.map((item, index) => (
            <li key={item} className={row}>
              <Position number={index + 1} />
              <span className="min-w-0 flex-1 break-words text-ink-900">{item}</span>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <p className="text-sm text-ink-600">Drag the handles to put these in order, first at the top.</p>
          <SortableList
            items={items}
            itemLabel={(item) => item.id}
            onReorder={async (ids) => {
              setOrder(ids);
              return undefined;
            }}
            className="grid gap-1.5"
            renderItem={(item, handle, position) => (
              <div className={cn(row, "touch-manipulation")}>
                {handle}
                <Position number={position} />
                <span className="min-w-0 flex-1 break-words text-ink-900">{item.id}</span>
              </div>
            )}
          />
        </>
      )}
      <Button className="w-full" disabled={disabled} onClick={() => onSave(order)}>
        Submit this order
      </Button>
    </div>
  );
}

function Position({ number }: Readonly<{ number: number }>) {
  return (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white/70 font-display text-sm font-extrabold">
      {number}
    </span>
  );
}
