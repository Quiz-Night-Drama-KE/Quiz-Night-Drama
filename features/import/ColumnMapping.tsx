"use client";

import { ChevronDownIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IMPORT_FIELDS } from "@/lib/import/table";
import type { Review, SetReview } from "./review";

type ColumnMappingProps = { idPrefix: string; headers: string[]; review: Review; setReview: SetReview };

const columnLabel = (headers: string[], index: number) => headers[index] || `Column ${index + 1}`;

/** Lets the host say which column holds what in a plain table. */
export function ColumnMapping({ idPrefix, headers, review, setReview }: Readonly<ColumnMappingProps>) {
  const needsMapping = review.map.question === null || review.map.answer === null;
  return (
    <Collapsible defaultOpen={needsMapping} className="group rounded-md border border-ink-200 bg-white">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between rounded-md px-3.5 py-2.5 font-bold outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)">
        Match your columns
        <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-3 px-3.5 pb-3.5 min-[600px]:grid-cols-3">
        {IMPORT_FIELDS.map((field) => (
          <Field key={field.key}>
            <FieldLabel htmlFor={`${idPrefix}-map-${field.key}`}>
              {field.label}
              {field.isRequired && <span aria-hidden className="text-red-700"> *</span>}
            </FieldLabel>
            <Select
              value={review.map[field.key] === null ? "none" : String(review.map[field.key])}
              onValueChange={(value) =>
                setReview((current) => ({
                  ...current,
                  map: { ...current.map, [field.key]: value === "none" || value === null ? null : Number(value) },
                  decisions: {},
                  edits: {},
                  current: 0,
                }))
              }
            >
              <SelectTrigger id={`${idPrefix}-map-${field.key}`} size="sm">
                <SelectValue>{(value: string) => (value === "none" ? "Not in file" : columnLabel(headers, Number(value)))}</SelectValue>
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="none">Not in file</SelectItem>
                {headers.map((header, index) => (
                  <SelectItem key={`column-${index}`} value={String(index)}>
                    {columnLabel(headers, index)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
