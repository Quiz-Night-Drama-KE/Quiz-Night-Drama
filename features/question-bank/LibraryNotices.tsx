"use client";

import { useRouter } from "next/navigation";
import { FreshnessCheckNotice } from "./FreshnessCheckNotice";
import { TopicTagNotice } from "./TopicTagNotice";

type Props = { untagged: number; unchecked: number };

/** The two AI chores for older questions: sort untagged ones into topics, and check for out-of-date answers. */
export function LibraryNotices({ untagged, unchecked }: Readonly<Props>) {
  const router = useRouter();
  const refresh = () => router.refresh();
  return (
    <div className="mb-4 grid gap-3 empty:hidden">
      <TopicTagNotice untagged={untagged} onTagged={refresh} hint="Without one they can’t be found by topic here or when filling a round." />
      <FreshnessCheckNotice unchecked={unchecked} onChecked={refresh} />
    </div>
  );
}
