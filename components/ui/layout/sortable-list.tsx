"use client"

import * as React from "react"
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { DragHandleIcon } from "@/components/icons"
import { cn } from "@/lib/utils"

type SortableListProps<Item extends { id: string }> = {
  items: Item[]
  itemLabel: (item: Item) => string
  onReorder: (ids: string[]) => Promise<string | undefined>
  renderItem: (item: Item, handle: React.ReactElement, position: number) => React.ReactNode
  className?: string
  as?: "ol" | "ul"
}

function SortableList<Item extends { id: string }>({ items, itemLabel, onReorder, renderItem, className, as: List = "ol" }: Readonly<SortableListProps<Item>>) {
  const [order, setOrder] = React.useState(items)
  const [error, setError] = React.useState("")
  const [source, setSource] = React.useState(items)
  if (source !== items) {
    setSource(items)
    setOrder(items)
  }

  const contextId = React.useId()
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const labelOf = (id: string | number) => {
    const item = order.find((entry) => entry.id === id)
    return item ? itemLabel(item) : "Item"
  }
  const positionOf = (id: string | number) => order.findIndex((entry) => entry.id === id) + 1

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const previous = order
    const next = arrayMove(order, positionOf(active.id) - 1, positionOf(over.id) - 1)
    setOrder(next)
    setError("")
    const failure = await onReorder(next.map((item) => item.id))
    if (failure) {
      setOrder(previous)
      setError(failure)
    }
  }

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "To move this, press Space, use the arrow keys to choose its new place, then press Space again. Press Escape to cancel." },
        announcements: {
          onDragStart: ({ active }) => `Picked up ${labelOf(active.id)}. It is in position ${positionOf(active.id)} of ${order.length}.`,
          onDragOver: ({ active, over }) => (over ? `${labelOf(active.id)} moved to position ${positionOf(over.id)} of ${order.length}.` : `${labelOf(active.id)} is not over a place.`),
          onDragEnd: ({ active, over }) => (over ? `${labelOf(active.id)} dropped in position ${positionOf(over.id)} of ${order.length}.` : `${labelOf(active.id)} dropped.`),
          onDragCancel: ({ active }) => `Moving ${labelOf(active.id)} cancelled. It stays in position ${positionOf(active.id)}.`,
        },
      }}
    >
      <SortableContext items={order.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <List className={className}>
          {order.map((item, index) => (
            <SortableItem key={item.id} id={item.id} label={itemLabel(item)}>
              {(handle) => renderItem(item, handle, index + 1)}
            </SortableItem>
          ))}
        </List>
      </SortableContext>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </DndContext>
  )
}

function SortableItem({ id, label, children }: Readonly<{ id: string; label: string; children: (handle: React.ReactElement) => React.ReactNode }>) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const { onKeyDown, onMouseDown, onTouchStart } = (listeners ?? {}) as Pick<React.DOMAttributes<HTMLElement>, "onKeyDown" | "onMouseDown" | "onTouchStart">
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      onKeyDown={onKeyDown}
      aria-label={`Move ${label}`}
      className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-sm text-ink-400 outline-none hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) active:cursor-grabbing"
    >
      <DragHandleIcon aria-hidden className="size-5" />
    </button>
  )
  return (
    <li
      ref={setNodeRef}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative cursor-grab active:cursor-grabbing", isDragging && "z-10 opacity-90 shadow-overlay")}
    >
      {children(handle)}
    </li>
  )
}

export { SortableList }
