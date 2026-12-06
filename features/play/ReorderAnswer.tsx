import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { AnswerProps } from "./answerTypes";

/** Reorder question: move items up and down, then save the order. */
export function ReorderAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const saved = question.myAnswer;
  const [order, setOrder] = useState<string[]>(Array.isArray(saved) ? saved : (question.items ?? []));
  const move = (from: number, to: number) => {
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setOrder(next);
  };
  return (
    <div className="grid gap-2">
      <ol className="grid gap-1.5">
        {order.map((item, index) => (
          <li
            key={item}
            className="flex min-w-0 items-center gap-2 rounded-md bg-type-reorder-bg px-2.5 py-1.5 font-bold text-type-reorder-fg"
          >
            <span aria-hidden className="shrink-0">{index + 1}</span>
            <span className="min-w-0 flex-1 break-words text-ink-900">{item}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move ${item} up`}
              disabled={disabled || index === 0}
              onClick={() => move(index, index - 1)}
            >
              <ArrowUpIcon aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move ${item} down`}
              disabled={disabled || index === order.length - 1}
              onClick={() => move(index, index + 1)}
            >
              <ArrowDownIcon aria-hidden />
            </Button>
          </li>
        ))}
      </ol>
      <Button
        className="w-full"
        disabled={disabled}
        onClick={() => onSave(order)}
      >
        Submit this order
      </Button>
    </div>
  );
}
