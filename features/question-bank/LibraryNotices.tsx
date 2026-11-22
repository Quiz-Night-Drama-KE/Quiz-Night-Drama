import { BackgroundSortNotice } from "./BackgroundSortNotice";

type Props = { untagged: number; unchecked: number };

/** Older questions AI is still sorting into topics or checking, in the background. */
export function LibraryNotices({ untagged, unchecked }: Readonly<Props>) {
  return (
    <div className="mb-4 grid gap-3 empty:hidden">
      <BackgroundSortNotice untagged={untagged} unchecked={unchecked} />
    </div>
  );
}
