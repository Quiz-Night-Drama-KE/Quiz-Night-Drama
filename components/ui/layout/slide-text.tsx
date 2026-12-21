import { type Inline, parseSlideText } from "@/lib/format/slideText"
import { cn } from "@/lib/utils"

function Parts({ parts }: { parts: Inline[] }) {
  return parts.map((part, index) => {
    let node: React.ReactNode = part.text
    if (part.italic) node = <em>{node}</em>
    if (part.bold) node = <strong className="font-extrabold">{node}</strong>
    return <span key={index}>{node}</span>
  })
}

/** Renders info slide text: paragraphs, **bold**, *italic* and bullet lists. Never renders HTML. */
function SlideText({ text, className }: Readonly<{ text: string; className?: string }>) {
  return (
    <div className={cn("grid gap-2", className)}>
      {parseSlideText(text).map((block, index) =>
        block.kind === "paragraph" ? (
          <p key={index}>
            <Parts parts={block.parts} />
          </p>
        ) : (
          <ul key={index} className="grid list-disc gap-1 pl-[1.2em] marker:text-pink-500">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>
                <Parts parts={item} />
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}

export { SlideText }
