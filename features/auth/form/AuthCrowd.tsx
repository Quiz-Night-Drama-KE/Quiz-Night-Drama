import { TeamAvatar } from "@/components/brand/TeamAvatar";

const CROWD = [
  { avatar: 3, colour: 0 },
  { avatar: 11, colour: 3 },
  { avatar: 0, colour: 2 },
  { avatar: 6, colour: 5 },
  { avatar: 14, colour: 6 },
  { avatar: 8, colour: 1 },
  { avatar: 1, colour: 4 },
  { avatar: 9, colour: 7 },
];
const PHONE_CROWD_SIZE = 7;

export function AuthCrowd() {
  return (
    <div aria-hidden className="relative z-0 -mb-2 flex justify-center -space-x-3">
      {CROWD.map(({ avatar, colour }, index) => (
        <TeamAvatar
          key={avatar}
          avatar={avatar}
          colour={colour}
          className={[
            "size-12 ring-[3px] ring-ink-900 min-[380px]:size-14 min-[480px]:size-16 [@media(max-height:800px)]:size-12 min-[860px]:[@media(max-height:800px)]:size-14",
            index % 2 ? "translate-y-1.5" : "",
            index < PHONE_CROWD_SIZE ? "" : "hidden min-[860px]:block",
          ].join(" ")}
        />
      ))}
    </div>
  );
}
