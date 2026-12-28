"use client"

import * as React from "react"
import { PlusIcon } from "@/components/icons"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/select/combobox"

const CREATE = "\u0000create:"

const normalize = (value: string) => value.trim().toLowerCase()

type CreatableComboboxProps = {
  id: string
  name: string
  options: string[]
  descriptions?: Record<string, string>
  value: string
  onValueChange: (value: string) => void
  onCreate?: (value: string) => void
  placeholder?: string
  createLabel?: (value: string) => string
  invalid?: boolean
  describedBy?: string
}

function CreatableCombobox({
  id,
  name,
  options,
  descriptions,
  value,
  onValueChange,
  onCreate,
  placeholder,
  createLabel = (text) => `Create “${text}”`,
  invalid,
  describedBy,
}: Readonly<CreatableComboboxProps>) {
  const [query, setQuery] = React.useState(value)
  const trimmed = query.trim()
  const exists = options.some((option) => normalize(option) === normalize(trimmed))
  const items = React.useMemo(() => (trimmed && !exists ? [...options, CREATE + trimmed] : options), [options, trimmed, exists])

  const choose = (next: string | null) => {
    if (next === null) return
    if (next.startsWith(CREATE)) {
      const created = next.slice(CREATE.length)
      onCreate?.(created)
      onValueChange(created)
      setQuery(created)
      return
    }
    onValueChange(next)
    setQuery(next)
  }

  return (
    <>
      <Combobox
        items={items}
        value={value || null}
        onValueChange={choose}
        inputValue={query}
        onInputValueChange={(text) => {
          setQuery(text)
          onValueChange(text.trim())
        }}
        itemToStringLabel={(item: string) => (item.startsWith(CREATE) ? item.slice(CREATE.length) : item)}
        filter={(item: string, search: string) => item.startsWith(CREATE) || normalize(item).includes(normalize(search))}
      >
        <ComboboxInput id={id} placeholder={placeholder} autoComplete="off" aria-invalid={invalid} aria-describedby={describedBy} />
        <ComboboxContent>
          <ComboboxEmpty>Type to add a new one.</ComboboxEmpty>
          <ComboboxList>
            {(item: string) =>
              item.startsWith(CREATE) ? (
                <ComboboxItem key={item} value={item} className="text-indigo-700">
                  <PlusIcon aria-hidden className="size-4" />
                  {createLabel(item.slice(CREATE.length))}
                </ComboboxItem>
              ) : (
                <ComboboxItem key={item} value={item}>
                  <span className="min-w-0 truncate">{item}</span>
                  {descriptions?.[item] && <span className="min-w-0 truncate text-sm font-normal text-ink-600">{descriptions[item]}</span>}
                </ComboboxItem>
              )
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <input type="hidden" name={name} value={value} />
    </>
  )
}

export { CreatableCombobox }
