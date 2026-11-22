import { Notice } from "@/components/ui/notice";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * Older questions still being sorted into topics or checked for out-of-date answers. AI does it in
 * the background on its own (after imports and whenever leftovers are seen), so there's nothing to click.
 */
export function BackgroundSortNotice({ untagged, unchecked }: Readonly<{ untagged: number; unchecked: number }>) {
  if (!untagged && !unchecked) return null;
  const work = [untagged ? `sorting ${plural(untagged, "question")} into topics` : "", unchecked ? `checking ${plural(unchecked, "question")} for out-of-date answers` : ""]
    .filter(Boolean)
    .join(" and ");
  return (
    <Notice tone="info" role="status" title="AI is tidying up your older questions">
      It’s {work} in the background. Until then, those questions may not show up when you search by topic. Check back in a minute or two.
    </Notice>
  );
}
