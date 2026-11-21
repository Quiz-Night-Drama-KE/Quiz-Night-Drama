import { UsersIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { PinTiles } from "./PinTiles";
import type { VenueView } from "./venue";
import { big, plural } from "./venueStyles";

/** The lobby on the venue screen: QR code, how to join, PIN and teams so far. */
export function VenueLobby({ view }: Readonly<{ view: VenueView }>) {
  const steps = [
    {
      id: "scan",
      content: (
        <>
          Scan the code, or go to{" "}
          <b className="text-(--color-screen-fg)">{view.joinAddress}</b>
        </>
      ),
    },
    { id: "pin", content: <>Enter the game PIN</> },
    {
      id: "name",
      content: <>Pick a team name. One phone per team{view.playersPerTeam ? `, up to ${view.playersPerTeam} players` : ""}</>,
    },
  ];
  const teamCount = view.teams.length;
  return (
    <div className="grid items-center gap-[clamp(1.5rem,4vw,4rem)] min-[860px]:grid-cols-[auto_1fr]">
      {view.qrSvg && (
        <figure className="grid justify-items-center gap-3 justify-self-center">
          {/* Generated on our server by the qrcode library from the join URL: only path data, never user text. */}
          <div className="w-[clamp(180px,26vw,340px)] rounded-lg border-(length:--outline-width) border-(--color-outline) bg-white p-[clamp(0.6rem,1.2vw,1rem)] shadow-[0_var(--lift)_0_var(--pink-500)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URL, nothing to optimise */}
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(view.qrSvg)}`}
              alt="QR code to join this game"
              className="block h-auto w-full"
            />
          </div>
          <figcaption className="font-display text-lg font-semibold text-(--color-screen-muted)">
            Scan to join
          </figcaption>
        </figure>
      )}
      <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] max-[859px]:justify-items-center max-[859px]:text-center">
        <h1 className={cn(big, "text-[clamp(2rem,4.5vw,4rem)]")}>
          Grab a phone and join the quiz
        </h1>
        <ol className="grid gap-2.5 text-[clamp(1rem,1.6vw,1.4rem)] text-(--color-screen-muted) max-[859px]:justify-items-start max-[859px]:text-left">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-[clamp(1.75rem,2.4vw,2.25rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(0.9rem,1.2vw,1.1rem)] font-extrabold text-indigo-700"
              >
                {index + 1}
              </span>
              <span>{step.content}</span>
            </li>
          ))}
        </ol>
        <PinTiles pin={view.pin} />
        <div className="grid gap-2 rounded-lg bg-(--color-screen-surface) px-4 py-3 max-[859px]:w-full">
          <p className="flex items-center gap-2 font-bold max-[859px]:justify-center">
            <UsersIcon aria-hidden className="size-5" />
            {teamCount
              ? view.maxTeams
                ? `${teamCount} of ${view.maxTeams} teams in`
                : `${teamCount} team${plural(teamCount)} in`
              : "Waiting for teams"}
            {!teamCount && (
              <span
                aria-hidden
                className="size-2 animate-pulse rounded-full bg-pink-500"
              />
            )}
          </p>
          {teamCount > 0 && (
            <ul className="flex flex-wrap gap-1.5 max-[859px]:justify-center">
              {view.teams.map((team) => (
                <li
                  key={team}
                  className="rounded-pill bg-(--color-screen-bg) px-3 py-1 text-[clamp(0.9rem,1.2vw,1.1rem)] font-bold animate-in fade-in-0 zoom-in-95"
                >
                  {team}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
