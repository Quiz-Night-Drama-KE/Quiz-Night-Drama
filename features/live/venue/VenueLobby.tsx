import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { UsersIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { PinTiles } from "./PinTiles";
import type { VenueView } from "../venueView/venue";
import { big, plural } from "./venueStyles";

/** Team names that fit the lobby without scrolling; past this the newest show, with a count of the rest. */
export const LOBBY_TEAM_LIMIT = 24;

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
  const shownTeams = view.teams.slice(-LOBBY_TEAM_LIMIT);
  const hiddenCount = teamCount - shownTeams.length;
  return (
    <div className="grid items-center gap-[clamp(1.5rem,min(4vw,6.4vh),4rem)] min-[860px]:grid-cols-[auto_1fr]">
      {view.qrSvg && (
        <figure className="grid justify-items-center gap-3 justify-self-center">
          {/* Generated on our server by the qrcode library from the join URL: only path data, never user text. */}
          <div className="w-[clamp(180px,min(26vw,41.6vh),340px)] rounded-lg border-(length:--outline-width) border-(--color-outline) bg-white p-[clamp(0.6rem,min(1.2vw,1.92vh),1rem)] shadow-[0_var(--lift)_0_var(--pink-500)]">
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
        <h1 className={cn(big, "text-[clamp(2rem,min(4.5vw,7.2vh),4rem)]")}>
          Grab a phone and join the quiz
        </h1>
        <ol className="grid gap-2.5 text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted) max-[859px]:justify-items-start max-[859px]:text-left">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-[clamp(1.75rem,min(2.4vw,3.84vh),2.25rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-extrabold text-indigo-700"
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
              {hiddenCount > 0 && (
                <li className="rounded-pill px-3 py-1 text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-bold text-(--color-screen-muted)">
                  +{hiddenCount} more
                </li>
              )}
              {shownTeams.map((team) => (
                <li
                  key={team.name}
                  className="flex items-center gap-2 rounded-pill bg-(--color-screen-bg) py-1 ps-1 pe-3 text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-bold animate-in fade-in-0 zoom-in-95"
                >
                  <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-[1.9em]" />
                  {team.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
