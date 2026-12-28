"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select"
import { cn } from "@/lib/utils"

const ANY = "any"

type Common<Value extends string> = {
  id: string
  label: string
  options: [Value, string][]
  className?: string
}

type RequiredChoice<Value extends string> = Common<Value> & { value: NoInfer<Value>; onChange: (value: NoInfer<Value>) => void; allowAny?: false }
type OptionalChoice<Value extends string> = Common<Value> & { value: NoInfer<Value> | undefined; onChange: (value: NoInfer<Value> | undefined) => void; allowAny: true }

function ChoiceSelect<Value extends string>(props: Readonly<RequiredChoice<Value> | OptionalChoice<Value>>) {
  const { id, label, options, className } = props
  const labels = new Map<string, string>(options)
  const anyLabel = `Any ${label.toLowerCase()}`
  const choose = (next: string | null) => {
    if (props.allowAny) props.onChange(!next || next === ANY ? undefined : (next as Value))
    else if (next) props.onChange(next as Value)
  }
  return (
    <div className={cn("grid min-w-0 gap-1", className)}>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <Select value={props.value ?? ANY} onValueChange={choose}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue>{(current: string) => labels.get(current) ?? anyLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {props.allowAny && <SelectItem value={ANY}>{anyLabel}</SelectItem>}
          {options.map(([value, optionLabel]) => (
            <SelectItem key={value} value={value}>
              {optionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export { ChoiceSelect }
