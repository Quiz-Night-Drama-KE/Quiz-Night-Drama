"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Section = { id: string; title: string };

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * "On this page" for a legal document: lists its h2 headings (giving each an id if it has none)
 * and highlights the section being read. On phones it folds into a disclosure above the text.
 */
export function LegalContents({ articleId }: Readonly<{ articleId: string }>) {
  const [sections, setSections] = useState<Section[]>([]);
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    const headings = Array.from(document.querySelectorAll<HTMLHeadingElement>(`#${articleId} h2`));
    headings.forEach((heading) => {
      if (!heading.id) heading.id = slugify(heading.textContent ?? "");
    });
    // Reading the rendered headings is the point: the pages stay plain JSX with no section list to maintain.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSections(headings.map((heading) => ({ id: heading.id, title: heading.textContent ?? "" })));
    // Highlight the first section on arrival, or the one the link pointed to (e.g. /privacy#retention).
    const linked = headings.find((heading) => `#${heading.id}` === window.location.hash);
    setActiveId((linked ?? headings[0])?.id ?? "");

    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    headings.forEach((heading) => observer.observe(heading));
    // The last sections can't scroll up to the top of the screen, so at the very bottom mark the last one.
    const markLastAtBottom = () => {
      const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const last = headings.at(-1);
      if (isAtBottom && last) setActiveId(last.id);
    };
    window.addEventListener("scroll", markLastAtBottom, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", markLastAtBottom);
    };
  }, [articleId]);

  if (!sections.length) return null;

  const list = (
    <ol className="grid border-l border-ink-200 text-sm">
      {sections.map((section, index) => {
        const isActive = activeId === section.id;
        return (
          <li key={section.id} className="-ml-px">
            <a
              href={`#${section.id}`}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "grid grid-cols-[1.75rem_1fr] items-baseline rounded-r-md border-l-2 py-2 pr-3 pl-3 leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
                isActive ? "border-indigo-700 bg-white font-bold text-ink-900 shadow-sm" : "border-transparent text-ink-600 hover:border-ink-600 hover:bg-white/60 hover:text-ink-900",
              )}
            >
              <span aria-hidden className={cn("font-semibold tabular-nums", isActive ? "text-indigo-700" : "text-ink-600")}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{section.title}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <details className="rounded-lg border border-ink-200 bg-white px-4 py-3 min-[1024px]:hidden">
        <summary className="cursor-pointer font-bold">On this page</summary>
        <nav aria-label="On this page" className="mt-3">
          {list}
        </nav>
      </details>
      <nav aria-label="On this page" className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto min-[1024px]:block">
        <p className="mb-3 pl-3 text-xs font-bold tracking-wider text-ink-600 uppercase">On this page</p>
        {list}
      </nav>
    </>
  );
}
