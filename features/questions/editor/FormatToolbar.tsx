"use client";

import { BoldIcon, BulletListIcon, ItalicIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { applyFormat } from "@/lib/format/slideText";

const FORMATS = [
  { format: "bold", label: "Bold", icon: BoldIcon },
  { format: "italic", label: "Italic", icon: ItalicIcon },
  { format: "list", label: "Bullet list", icon: BulletListIcon },
] as const;

type FormatToolbarProps = { textareaId: string; value: string; onChange: (value: string) => void };

/** B / I / list buttons that add markdown-style markers around the textarea selection. */
export function FormatToolbar({ textareaId, value, onChange }: Readonly<FormatToolbarProps>) {
  const apply = (format: (typeof FORMATS)[number]["format"]) => {
    const field = document.getElementById(textareaId) as HTMLTextAreaElement | null;
    const result = applyFormat(value, field?.selectionStart ?? value.length, field?.selectionEnd ?? value.length, format);
    onChange(result.text);
    requestAnimationFrame(() => {
      field?.focus();
      field?.setSelectionRange(result.start, result.end);
    });
  };
  return (
    <div role="toolbar" aria-label="Text formatting" aria-controls={textareaId} className="mb-1.5 flex gap-1">
      {FORMATS.map(({ format, label, icon: Icon }) => (
        <Button key={format} type="button" variant="outline" size="icon-sm" aria-label={label} title={label} onClick={() => apply(format)}>
          <Icon aria-hidden />
        </Button>
      ))}
    </div>
  );
}
