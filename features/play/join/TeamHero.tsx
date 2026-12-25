import { TeamAvatar, teamColourFill } from "@/components/brand/TeamAvatar";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  avatar: number;
  colour: number;
  /** Line under the team name, such as the night's title. */
  subtitle: string;
  /** The team name's heading level: h1 when it's the page's title, h2 under another heading. */
  as?: "h1" | "h2";
  children?: React.ReactNode;
  className?: string;
};

/**
 * The team's card: their character big on a band of the team's colour, like a pass they hold all
 * night. Used while waiting in the lobby and when the game ends; in play the header shrinks to a row.
 */
export function TeamHero({ name, avatar, colour, subtitle, as: Heading = "h1", children, className }: Readonly<Props>) {
  return (
    <section
      className={cn(
        "relative mb-(--lift) grid justify-items-center gap-4 overflow-hidden rounded-xl border-(length:--outline-width) border-ink-900 bg-white px-5 pb-6 text-center shadow-[0_var(--lift)_0_var(--shadow-neutral)]",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-28 border-b-(length:--outline-width) border-ink-900 bg-[radial-gradient(circle,rgb(255_255_255/0.35)_1.5px,transparent_1.6px)] bg-size-[14px_14px]"
        style={{ backgroundColor: teamColourFill(colour) }}
      />
      <TeamAvatar avatar={avatar} colour={colour} className="relative mt-12 size-32 border-(length:--outline-width) border-ink-900 shadow-[0_var(--lift-sm)_0_var(--shadow-neutral)]" />
      <div className="grid gap-1">
        <Heading className="font-display text-[clamp(2rem,10vw,2.75rem)] leading-[1.05] font-extrabold text-balance wrap-break-word">{name}</Heading>
        <p className="text-ink-600">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}
